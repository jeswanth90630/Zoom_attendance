/**
 * EduTrack — Premium Chart.js Configuration
 */

// Global Chart.js defaults matching Space Nebula styling
Chart.defaults.color = '#9ca3af';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.05)';
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

const COLORS = {
    purple:      '#8b5cf6',
    purpleGlow:  'rgba(139, 92, 246, 0.15)',
    cyan:        '#06b6d4',
    cyanGlow:    'rgba(6, 182, 212, 0.15)',
    pink:        '#ec4899',
    success:     '#10b981',
    successGlow: 'rgba(16, 185, 129, 0.15)',
    warning:     '#f59e0b',
    warningGlow: 'rgba(245, 158, 11, 0.15)',
    danger:      '#f43f5e',
    dangerGlow:  'rgba(244, 63, 94, 0.15)',
    muted:       '#4b5563',
};

/**
 * Render the attendance trend line chart with elegant gradient backgrounds.
 */
function renderTrendChart(canvasId, labels, rates) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    // Create a beautiful linear gradient for line fill
    const canvasCtx = ctx.getContext('2d');
    const gradient = canvasCtx.createLinearGradient(0, 0, 0, ctx.height || 220);
    gradient.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
    gradient.addColorStop(0.5, 'rgba(139, 92, 246, 0.15)');
    gradient.addColorStop(1, 'rgba(13, 12, 22, 0.02)');

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Attendance Rate (%)',
                data: rates,
                borderColor: COLORS.cyan,
                backgroundColor: gradient,
                borderWidth: 3,
                pointBackgroundColor: COLORS.cyan,
                pointBorderColor: '#0c0a11',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 8,
                pointHoverBackgroundColor: COLORS.cyan,
                pointHoverBorderColor: '#ffffff',
                pointHoverBorderWidth: 3,
                fill: true,
                tension: 0.38,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(13, 12, 22, 0.85)',
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false,
                    titleFont: { family: "'Outfit', sans-serif", weight: 'bold', size: 13 },
                    bodyFont: { size: 12 },
                    callbacks: {
                        label: ctx => ` ${ctx.parsed.y.toFixed(1)}% Attendance`,
                    },
                },
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { maxRotation: 45, font: { size: 10, weight: 600 } },
                },
                y: {
                    min: 0, max: 100,
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { callback: v => v + '%', font: { size: 10 } },
                },
            },
            interaction: { intersect: false, mode: 'index' },
        },
    });
}

/**
 * Render the per-student bar chart.
 */
function renderBarChart(canvasId, labels, rates) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !labels.length) return null;

    // Categorize bars dynamically
    const bgColors = rates.map(r =>
        r >= 75 ? 'rgba(16, 185, 129, 0.35)'
               : r >= 50 ? 'rgba(245, 158, 11, 0.35)'
                          : 'rgba(244, 63, 94, 0.35)'
    );
    const borderColors = rates.map(r =>
        r >= 75 ? COLORS.success : r >= 50 ? COLORS.warning : COLORS.danger
    );

    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Attendance Rate (%)',
                data: rates,
                backgroundColor: bgColors,
                borderColor: borderColors,
                borderWidth: 1.5,
                borderRadius: 5,
                barPercentage: 0.6,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(13, 12, 22, 0.85)',
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                    borderWidth: 1,
                    displayColors: false,
                    callbacks: {
                        label: ctx => ` ${ctx.parsed.y.toFixed(1)}%`,
                    },
                },
            },
            scales: {
                x: { grid: { display: false }, ticks: { maxRotation: 45, font: { size: 10, weight: 600 } } },
                y: {
                    min: 0, max: 100,
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { callback: v => v + '%', font: { size: 10 } },
                },
            },
        },
    });
}

/**
 * Render the present/absent/partial pie chart.
 */
function renderPieChart(canvasId, present, absent, partial) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    return new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Present', 'Absent', 'Partial'],
            datasets: [{
                data: [present, absent, partial],
                backgroundColor: [
                    'rgba(16, 185, 129, 0.45)',
                    'rgba(244, 63, 94, 0.45)',
                    'rgba(245, 158, 11, 0.45)',
                ],
                borderColor: [COLORS.success, COLORS.danger, COLORS.warning],
                borderWidth: 2,
                hoverOffset: 10,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '72%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { padding: 12, usePointStyle: true, pointStyle: 'circle', font: { size: 11, weight: 600 } },
                },
                tooltip: {
                    backgroundColor: 'rgba(13, 12, 22, 0.85)',
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                    borderWidth: 1,
                    callbacks: {
                        label: ctx => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
                            return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`;
                        },
                    },
                },
            },
        },
    });
}

/**
 * Render a student's individual attendance mini chart.
 */
function renderStudentMiniChart(canvasId, labels, statuses, durations) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Status (Present/Absent)',
                    data: statuses,
                    backgroundColor: statuses.map(s =>
                        s === 1 ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)'
                    ),
                    borderColor: statuses.map(s =>
                        s === 1 ? COLORS.success : COLORS.danger
                    ),
                    borderWidth: 1.5,
                    borderRadius: 4,
                    yAxisID: 'y',
                    barPercentage: 0.5,
                },
                {
                    label: 'Duration (min)',
                    data: durations,
                    type: 'line',
                    borderColor: COLORS.cyan,
                    backgroundColor: 'transparent',
                    borderWidth: 2.5,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    tension: 0.35,
                    yAxisID: 'y2',
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { usePointStyle: true, font: { size: 10, weight: 600 } } },
                tooltip: {
                    backgroundColor: 'rgba(13, 12, 22, 0.85)',
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                    borderWidth: 1,
                }
            },
            scales: {
                y: {
                    min: 0, max: 1,
                    position: 'left',
                    ticks: { callback: v => v === 1 ? '✓' : '✗', font: { size: 11, weight: 'bold' } },
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                },
                y2: {
                    position: 'right',
                    grid: { display: false },
                    ticks: { callback: v => v + 'm', font: { size: 9 } },
                },
            },
        },
    });
}
