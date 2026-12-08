const ROADS = ["North", "South", "East", "West"];

let state = {
    simulation_step: 0,
    roads: [
        { name: "North", vehicles: 20, waiting_time: 0, history_weight: 1.0, emergency_level: 0, accident: false, pedestrian: false },
        { name: "South", vehicles: 30, waiting_time: 0, history_weight: 1.0, emergency_level: 0, accident: false, pedestrian: false },
        { name: "East", vehicles: 15, waiting_time: 0, history_weight: 1.0, emergency_level: 0, accident: false, pedestrian: false },
        { name: "West", vehicles: 25, waiting_time: 0, history_weight: 1.0, emergency_level: 0, accident: false, pedestrian: false }
    ]
};

let autoPlayInterval = null;
let isProcessing = false;

// Initialize forms
function initForms() {
    const container = document.getElementById('road-config-forms');
    container.innerHTML = '';

    state.roads.forEach((road, index) => {
        const form = document.createElement('div');
        form.className = `config-form ${index === 0 ? 'active' : ''}`;
        form.id = `form-${road.name}`;

        form.innerHTML = `
            <div class="form-group">
                <label>Vehicles (0-100)</label>
                <div class="dual-input">
                    <input type="range" id="input-veh-${road.name}" min="0" max="100" value="${road.vehicles}">
                    <input type="number" id="input-veh-num-${road.name}" min="0" max="100" value="${road.vehicles}">
                </div>
            </div>
            <div class="form-group">
                <label>Waiting Time (Auto-managed)</label>
                <input type="number" id="input-wait-${road.name}" value="${road.waiting_time}" readonly>
            </div>
            <div class="form-group">
                <label>History Weight (Auto-managed)</label>
                <input type="number" id="input-hist-${road.name}" value="${road.history_weight}" step="0.1" readonly>
            </div>
            <div class="form-group">
                <label>Emergency Level</label>
                <select id="input-em-${road.name}">
                    <option value="0" ${road.emergency_level == 0 ? 'selected' : ''}>None (0)</option>
                    <option value="1" ${road.emergency_level == 1 ? 'selected' : ''}>Ambulance (1)</option>
                    <option value="2" ${road.emergency_level == 2 ? 'selected' : ''}>Fire Truck (2)</option>
                    <option value="3" ${road.emergency_level == 3 ? 'selected' : ''}>VIP (3)</option>
                </select>
            </div>
            <div class="form-group control-row">
                <label class="toggle-switch">
                    <input type="checkbox" id="input-acc-${road.name}" ${road.accident ? 'checked' : ''}>
                    <span class="slider round"></span>
                </label>
                <span>Accident Active</span>
            </div>
            <div class="form-group control-row">
                <label class="toggle-switch">
                    <input type="checkbox" id="input-ped-${road.name}" ${road.pedestrian ? 'checked' : ''}>
                    <span class="slider round"></span>
                </label>
                <span>Pedestrian Crossing</span>
            </div>
        `;
        container.appendChild(form);

        // Sync dual inputs and update state
        const sliderVeh = document.getElementById(`input-veh-${road.name}`);
        const numVeh = document.getElementById(`input-veh-num-${road.name}`);

        sliderVeh.addEventListener('input', (e) => {
            numVeh.value = e.target.value;
            road.vehicles = parseInt(e.target.value);
            syncHeatmapCell(road);
        });

        numVeh.addEventListener('input', (e) => {
            let val = parseInt(e.target.value) || 0;
            if (val > 100) val = 100;
            sliderVeh.value = val;
            road.vehicles = val;
            syncHeatmapCell(road);
        });

        document.getElementById(`input-em-${road.name}`).addEventListener('change', (e) => {
            road.emergency_level = parseInt(e.target.value);
            syncHeatmapCell(road);
        });

        document.getElementById(`input-acc-${road.name}`).addEventListener('change', (e) => {
            road.accident = e.target.checked;
            syncHeatmapCell(road);
        });

        document.getElementById(`input-ped-${road.name}`).addEventListener('change', (e) => {
            road.pedestrian = e.target.checked;
            syncHeatmapCell(road);
        });
    });

    // Tab switching
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            tabs.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');

            const roadIndex = e.target.getAttribute('data-road');
            document.querySelectorAll('.config-form').forEach((f, idx) => {
                f.classList.toggle('active', idx == roadIndex);
            });
        });
    });
}

function syncStateToForms() {
    state.roads.forEach(road => {
        document.getElementById(`input-veh-${road.name}`).value = road.vehicles;
        document.getElementById(`input-veh-num-${road.name}`).value = road.vehicles;
        document.getElementById(`input-wait-${road.name}`).value = road.waiting_time;
        document.getElementById(`input-hist-${road.name}`).value = road.history_weight.toFixed(1);
    });
}

function syncHeatmapCell(road, metrics = null) {
    const countEl = document.getElementById(`count-${road.name}`);
    const barEl = document.getElementById(`bar-${road.name}`);
    const cellEl = document.getElementById(`cell-${road.name}`);
    const indEl = document.getElementById(`indicators-${road.name}`);

    countEl.textContent = road.vehicles;
    barEl.style.width = `${road.vehicles}%`;

    // Update colors
    cellEl.className = 'heatmap-cell';
    if (road.vehicles >= 70) cellEl.classList.add('status-critical');
    else if (road.vehicles > 40) cellEl.classList.add('status-red');
    else if (road.vehicles > 15) cellEl.classList.add('status-orange');
    else cellEl.classList.add('status-green');

    // Indicators
    let indicators = '';
    if (road.emergency_level > 0) indicators += `<span title="Emergency Level ${road.emergency_level}">🚨</span>`;
    if (road.accident) indicators += `<span title="Accident">⚠️</span>`;
    if (road.pedestrian) indicators += `<span title="Pedestrian">🚶</span>`;
    if (road.waiting_time >= 5) indicators += `<span title="Starvation Risk">⏳</span>`;
    if (road.vehicles > 50) indicators += `<span title="Spillback Risk">⚡</span>`;
    indEl.innerHTML = indicators;

    if (metrics) {
        document.getElementById(`score-${road.name}`).textContent = metrics.congestion_score.toFixed(1);
        document.getElementById(`wait-${road.name}`).textContent = metrics.waiting_time;

        const signalEl = document.getElementById(`signal-${road.name}`);
        if (metrics.signal_state === "GREEN") {
            signalEl.textContent = "🟢";
            signalEl.classList.add('blink');
        } else {
            signalEl.textContent = "🔴";
            signalEl.classList.remove('blink');
        }
    }
}

async function simulateStep() {
    if (isProcessing) return;
    isProcessing = true;

    const btnNext = document.getElementById('btn-next-step');
    btnNext.disabled = true;
    btnNext.textContent = 'Processing...';

    // Update history weights
    state.roads.forEach(r => {
        if (r.vehicles > 0) {
            r.history_weight = Math.min(5.0, r.history_weight + 0.1);
        }
    });

    try {
        const response = await fetch('/api/simulate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(state)
        });

        const result = await response.json();

        if (result.error) {
            showError(result.error_message, result.affected_road);
            toggleAutoPlay(false);
        } else {
            updateUI(result);
        }
    } catch (e) {
        console.error(e);
        showError("Network error or server unavailable.");
        toggleAutoPlay(false);
    } finally {
        isProcessing = false;
        btnNext.disabled = false;
        btnNext.textContent = 'Next Step';
    }
}

function updateUI(data) {
    state.simulation_step++;

    // Update local state from response
    data.road_metrics.forEach(rm => {
        const road = state.roads.find(r => r.name === rm.name);
        if (road) {
            // Apply deadlock recovery if needed manually
            if (data.deadlock_detected && data.most_congested_road === road.name) {
                road.vehicles = Math.floor(road.vehicles * (1 - data.recovery_percentage / 100));
            } else {
                road.vehicles = rm.vehicles;
            }
            road.waiting_time = rm.waiting_time;
            syncHeatmapCell(road, rm);
        }
    });

    syncStateToForms();

    // Metrics
    document.getElementById('metric-step').textContent = state.simulation_step;
    document.getElementById('metric-total').textContent = data.performance_metrics.total_vehicles;
    document.getElementById('metric-wait').textContent = data.performance_metrics.average_waiting_time.toFixed(1);
    document.getElementById('metric-efficiency').textContent = `${data.performance_metrics.system_efficiency.toFixed(1)}%`;

    // Alerts
    const alertsContainer = document.getElementById('alerts-container');
    alertsContainer.innerHTML = '';

    if (data.deadlock_detected) {
        addAlert(`System deadlock detected! Recovery: Removing ${data.recovery_percentage}% from ${data.most_congested_road}`, 'alert-deadlock');
    }

    if (data.emergency_override) {
        addAlert(`Emergency Vehicle (Level ${data.emergency_level_active}) overriding signal on ${data.green_road}`, 'alert-emergency');
    }

    Object.entries(data.queue_overflow_warning || {}).forEach(([road, val]) => {
        addAlert(`Queue overflow on ${road}: ${val} vehicles`, 'alert-queue_overflow');
    });

    Object.entries(data.spillback_warning || {}).forEach(([road, val]) => {
        if (!data.queue_overflow_warning[road]) {
            addAlert(`Spillback risk on ${road}: ${val} vehicles`, 'alert-spillback');
        }
    });

    Object.entries(data.starvation_detected || {}).forEach(([road, val]) => {
        addAlert(`Road starvation on ${road}: waiting ${val} steps`, 'alert-starvation');
    });
}

function addAlert(message, className) {
    const div = document.createElement('div');
    div.className = `alert ${className}`;
    div.textContent = message;
    document.getElementById('alerts-container').appendChild(div);
}

function resetSimulation() {
    toggleAutoPlay(false);
    state.simulation_step = 0;
    state.roads.forEach(r => {
        r.vehicles = 0;
        r.waiting_time = 0;
        r.history_weight = 1.0;
        r.emergency_level = 0;
        r.accident = false;
        r.pedestrian = false;
        syncHeatmapCell(r, { congestion_score: 0, waiting_time: 0, signal_state: "RED" });

        // Reset toggles in form
        document.getElementById(`input-em-${r.name}`).value = 0;
        document.getElementById(`input-acc-${r.name}`).checked = false;
        document.getElementById(`input-ped-${r.name}`).checked = false;
    });
    syncStateToForms();

    document.getElementById('metric-step').textContent = '0';
    document.getElementById('metric-total').textContent = '0';
    document.getElementById('metric-wait').textContent = '0.0';
    document.getElementById('metric-efficiency').textContent = '100%';
    document.getElementById('alerts-container').innerHTML = '';
}

function toggleAutoPlay(forceState) {
    const toggle = document.getElementById('toggle-autoplay');
    const isPlaying = forceState !== undefined ? forceState : toggle.checked;
    toggle.checked = isPlaying;

    if (isPlaying) {
        const speed = parseInt(document.getElementById('slider-speed').value);
        autoPlayInterval = setInterval(simulateStep, speed);
    } else {
        clearInterval(autoPlayInterval);
    }
}

function showError(msg, road) {
    document.getElementById('error-message').textContent = msg;
    document.getElementById('error-road').textContent = road ? `Affected Road: ${road}` : '';
    document.getElementById('error-modal').classList.add('active');
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initForms();

    // Initial sync
    state.roads.forEach(r => syncHeatmapCell(r, { congestion_score: 0, waiting_time: 0, signal_state: "RED" }));

    document.getElementById('btn-next-step').addEventListener('click', simulateStep);
    document.getElementById('btn-reset').addEventListener('click', resetSimulation);

    document.getElementById('toggle-autoplay').addEventListener('change', (e) => {
        toggleAutoPlay(e.target.checked);
    });

    document.getElementById('slider-speed').addEventListener('input', (e) => {
        document.getElementById('speed-display').textContent = `${e.target.value} ms`;
        if (document.getElementById('toggle-autoplay').checked) {
            toggleAutoPlay(false);
            toggleAutoPlay(true); // Restart interval with new speed
        }
    });

    document.getElementById('btn-dismiss-error').addEventListener('click', () => {
        document.getElementById('error-modal').classList.remove('active');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

        if (e.code === 'Space') {
            e.preventDefault();
            simulateStep();
        } else if (e.code === 'KeyR') {
            resetSimulation();
        } else if (e.code === 'KeyA') {
            const toggle = document.getElementById('toggle-autoplay');
            toggleAutoPlay(!toggle.checked);
        }
    });
});
