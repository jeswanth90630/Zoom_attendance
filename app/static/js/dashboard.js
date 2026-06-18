/**
 * EduTrack — Dashboard Controller
 * Handles: live polling, chart init, dynamic data loading, match confirmations, and 2D Heatmap
 */

let trendChart = null;
let pieChart   = null;
let barChart   = null;

// ─── Init on DOM ready ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    await initChartsAndWidgets();
    initLivePolling();
});

// ─── Chart & Widget Initialization ───────────────────────────────
async function initChartsAndWidgets() {
    const data = window.DASHBOARD_DATA || {};

    // 1. Render Trend line chart (historical per-session average)
    trendChart = renderTrendChart('trendChart', data.chartLabels || [], data.chartRates || []);

    // 2. Fetch and render Heatmap & Pie Chart (Calculated from actual heatmap cells)
    const heatmapLoaded = await renderHeatmap('heatmapContainer');

    // 3. Fetch and render Bar Chart (Roster student rates)
    await loadBarChart();

    // 4. Fetch and render AI Forecasting & Anomalies
    await initAiInsights();
}

async function renderHeatmap(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return false;

    try {
        const resp = await fetch('/api/attendance/heatmap');
        const data = await resp.json();

        if (!data.sessions || data.sessions.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">No completed sessions available to render heatmap.</p>';
            loadPieChart(null); // render empty pie chart
            return false;
        }

        // Store heatmap data globally for name filter listener
        window.HEATMAP_DATA = data;
        drawHeatmapGrid(data);

        // Render Pie Chart breakdown for the last session
        loadPieChart(data);

        // Bind search input
        const searchInput = document.getElementById('heatmapSearchInput');
        if (searchInput) {
            searchInput.removeEventListener('input', onHeatmapSearch);
            searchInput.addEventListener('input', onHeatmapSearch);
        }

        return true;
    } catch (e) {
        console.error('Heatmap render failed:', e);
        container.innerHTML = '<p class="text-muted text-center py-4">Failed to load attendance heatmap.</p>';
        loadPieChart(null);
        return false;
    }
}

function drawHeatmapGrid(data, filterText = '') {
    const container = document.getElementById('heatmapContainer');
    if (!container) return;

    const query = filterText.toLowerCase().trim();
    const filteredStudents = data.students.filter(st => st.name.toLowerCase().includes(query));

    if (filteredStudents.length === 0) {
        container.innerHTML = '<p class="text-muted text-center py-4">No matching students found.</p>';
        return;
    }

    let html = `<table class="heatmap-table">`;
    
    // Headers
    html += `<thead><tr><th class="student-header">Student</th>`;
    data.sessions.forEach(s => {
        html += `<th title="${s.topic}">${s.date}</th>`;
    });
    html += `</tr></thead><tbody>`;

    // Rows
    filteredStudents.forEach(st => {
        html += `<tr><td class="student-cell">${st.name}</td>`;
        st.cells.forEach(cell => {
            let cellClass = 'heatmap-empty';
            let statusText = 'No Event';
            if (cell.status === 'present') {
                cellClass = 'heatmap-present';
                statusText = 'Present';
            } else if (cell.status === 'partial') {
                cellClass = 'heatmap-partial';
                statusText = 'Partial';
            } else if (cell.status === 'absent') {
                cellClass = 'heatmap-absent';
                statusText = 'Absent';
            }

            const tooltipText = `${st.name}\nStatus: ${statusText}\nDuration: ${cell.duration} min\nConfidence: ${cell.confidence}%`;
            html += `<td>
                <div class="heatmap-cell ${cellClass}" title="${tooltipText}">
                    ${cell.duration > 0 ? cell.duration + 'm' : '—'}
                </div>
            </td>`;
        });
        html += `</tr>`;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
}

function onHeatmapSearch(e) {
    if (window.HEATMAP_DATA) {
        drawHeatmapGrid(window.HEATMAP_DATA, e.target.value);
    }
}

async function loadPieChart(heatmapData) {
    if (!heatmapData || !heatmapData.sessions || heatmapData.sessions.length === 0) {
        renderPieChart('pieChart', 0, 0, 0);
        return;
    }

    // Get stats from the last session
    const lastSession = heatmapData.sessions[heatmapData.sessions.length - 1];
    const lastSessionId = lastSession.id;

    let present = 0;
    let partial = 0;
    let absent = 0;

    heatmapData.students.forEach(st => {
        const cell = st.cells.find(c => c.session_id === lastSessionId);
        if (cell) {
            if (cell.status === 'present') present++;
            else if (cell.status === 'partial') partial++;
            else if (cell.status === 'absent') absent++;
        }
    });

    pieChart = renderPieChart('pieChart', present, absent, partial);
}

async function loadBarChart() {
    try {
        const resp = await fetch('/api/students/risk');
        const students = await resp.json();

        if (students.length > 0) {
            const labels = students.map(s => s.name);
            const rates  = students.map(s => s.attendance_rate);
            barChart = renderBarChart('barChart', labels, rates);
        } else {
            const trendResp = await fetch('/api/attendance/trend?days=90');
            const trendData = await trendResp.json();
            if (trendData.labels && trendData.labels.length > 0) {
                barChart = renderBarChart('barChart', trendData.labels, trendData.rates);
            }
        }
    } catch (e) {
        console.warn('Bar chart load failed:', e);
    }
}

// ─── AI Insights & Forecasting ────────────────────────────────────
async function initAiInsights() {
    try {
        const resp = await fetch('/api/dashboard/insights');
        const data = await resp.json();

        // Forecast
        const forecastVal = document.getElementById('aiForecastValue');
        const forecastRange = document.getElementById('aiForecastRange');
        const forecastBar = document.getElementById('aiForecastBar');
        const trendIndicator = document.getElementById('aiTrendIndicator');

        if (data.forecast && data.forecast.forecast !== null) {
            const fc = data.forecast.forecast;
            if (forecastVal) forecastVal.textContent = `${fc.toFixed(1)}%`;
            if (forecastRange) forecastRange.textContent = `${data.forecast.confidence_low.toFixed(1)}% - ${data.forecast.confidence_high.toFixed(1)}%`;
            if (forecastBar) forecastBar.style.width = `${fc}%`;

            if (trendIndicator) {
                trendIndicator.className = 'trend-pill';
                let iconClass = 'bi-arrow-right';
                let text = 'Stable';
                if (data.forecast.trend === 'up') {
                    trendIndicator.classList.add('trend-up');
                    iconClass = 'bi-arrow-up-right';
                    text = 'Improving';
                } else if (data.forecast.trend === 'down') {
                    trendIndicator.classList.add('trend-down');
                    iconClass = 'bi-arrow-down-right';
                    text = 'Decline';
                } else {
                    trendIndicator.classList.add('trend-stable');
                    iconClass = 'bi-arrow-right';
                    text = 'Stable';
                }
                trendIndicator.innerHTML = `<i class="bi ${iconClass}"></i><span>${text}</span>`;
            }
        } else {
            if (forecastVal) forecastVal.textContent = 'N/A';
            if (forecastRange) forecastRange.textContent = 'No sessions yet';
            if (forecastBar) forecastBar.style.width = '0%';
        }

        // Anomalies
        const anomalyContainer = document.getElementById('aiAnomalyAlertsContainer');
        if (anomalyContainer) {
            if (data.anomalies && data.anomalies.length > 0) {
                anomalyContainer.innerHTML = '';
                data.anomalies.forEach(an => {
                    anomalyContainer.innerHTML += `
                        <div class="anomaly-alert-card mb-2">
                            <i class="bi bi-exclamation-octagon-fill text-danger mt-1" style="font-size: 16px; flex-shrink:0;"></i>
                            <div>
                                <span class="d-block text-white fw-bold" style="font-size:12px;">${an.topic || 'Session Anomaly'}</span>
                                <span class="d-block text-muted small" style="font-size:11px; line-height: 1.3; margin-top:2px;">
                                    Attendance dropped to <b>${an.attendance_rate}%</b> (Mean: ${an.mean_rate}%, -${an.deviation}%)
                                </span>
                            </div>
                        </div>
                    `;
                });
            } else {
                anomalyContainer.innerHTML = `
                    <div class="text-muted small py-2">
                        <i class="bi bi-check-circle text-success me-1"></i>No anomalies detected in this course
                    </div>
                `;
            }
        }

    } catch (e) {
        console.warn('Failed to load AI insights:', e);
    }
}

// ─── Live Session Polling ─────────────────────────────────────────
function initLivePolling() {
    const sessionId = window.DASHBOARD_DATA?.liveSessionId;
    if (!sessionId) return;

    // Show topbar live indicator
    const indicator = document.getElementById('liveIndicator');
    if (indicator) indicator.style.display = 'flex';

    pollLiveSession(sessionId);
    setInterval(() => pollLiveSession(sessionId), 30000);
}

async function pollLiveSession(sessionId) {
    try {
        const resp = await fetch(`/api/session/${sessionId}/live`);
        const data = await resp.json();

        if (!data.is_live) return;

        // Update participant count
        const partEl = document.getElementById('liveParticipants');
        if (partEl) partEl.textContent = data.participant_count ?? '—';

        // Update duration
        const durEl = document.getElementById('liveDuration');
        if (durEl) {
            const mins = Math.floor((data.duration_seconds || 0) / 60);
            const hrs  = Math.floor(mins / 60);
            const rem  = mins % 60;
            durEl.textContent = hrs > 0 ? `${hrs}h ${rem}m` : `${mins}m`;
        }
    } catch (e) {
        console.warn('Live poll failed:', e);
    }
}

// ─── Match Confirmation (Review Queue) ────────────────────────────
async function confirmMatch(recordId, studentId, zoomName, zoomEmail, confirmed) {
    const row = document.getElementById(`reviewRow${recordId}`);

    try {
        const resp = await fetch(`/students/${studentId}/link`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                zoom_name: zoomName,
                zoom_email: zoomEmail,
                record_id: recordId,
                confirmed: confirmed,
            }),
        });
        const data = await resp.json();

        if (data.success && row) {
            row.style.transition = 'opacity 0.4s, transform 0.4s';
            row.style.opacity = '0';
            row.style.transform = 'translateX(20px)';
            setTimeout(() => {
                row.remove();
                // If the review queue is empty, we can reload to clean up container
                const queueTable = document.querySelector('.review-card tbody');
                if (queueTable && queueTable.children.length === 0) {
                    location.reload();
                }
            }, 400);

            Swal.fire({
                toast: true,
                position: 'bottom-end',
                icon: confirmed ? 'success' : 'info',
                title: confirmed ? 'Match confirmed' : 'Match rejected',
                showConfirmButton: false,
                timer: 3000,
                background: '#0d0c16',
                color: '#f3f4f6',
                iconColor: confirmed ? '#10b981' : '#f43f5e'
            });
        }
    } catch (e) {
        Swal.fire({
            toast: true,
            position: 'bottom-end',
            icon: 'error',
            title: 'Failed to save confirmation',
            showConfirmButton: false,
            timer: 3000,
            background: '#0d0c16',
            color: '#f3f4f6'
        });
    }
}

// ─── Toast Helper ─────────────────────────────────────────────────
function showToast(message, type = 'success') {
    Swal.fire({
        toast: true,
        position: 'bottom-end',
        icon: type === 'danger' ? 'error' : (type === 'warning' ? 'warning' : 'success'),
        title: message,
        showConfirmButton: false,
        timer: 3500,
        background: '#0d0c16',
        color: '#f3f4f6'
    });
}
