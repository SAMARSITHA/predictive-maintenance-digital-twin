import { useState } from 'react';

import Engine3D from './Engine3D';

// ======================================================
// DIGITAL TWIN PAGE
// ======================================================

export default function DigitalTwin() {
  const [selectedSensor, setSelectedSensor] = useState('sensor_14');

  // ====================================================
  // SENSOR DATA
  // ====================================================

  // normalizedPosition values are approximate:
  // [X, Y, Z] ranges from -1 to 1.
  // We will fine-tune these against your model.

  const sensors = [
    {
      id: 'sensor_14',

      name: 'Sensor 14',

      status: 'FAULT',

      value: '3.0 σ',

      evidence: '14.355',

      persistence: '23 cycles',

      normalizedPosition: [0.15, 0.15, 0.9],
    },

    {
      id: 'sensor_9',

      name: 'Sensor 9',

      status: 'HEALTHY',

      value: '1.2 σ',

      evidence: '—',

      persistence: 'Normal',

      normalizedPosition: [-0.75, 0.05, 0.8],
    },

    {
      id: 'sensor_11',

      name: 'Sensor 11',

      status: 'HEALTHY',

      value: '0.8 σ',

      evidence: '—',

      persistence: 'Normal',

      normalizedPosition: [0.75, -0.1, 0.8],
    },

    {
      id: 'sensor_4',

      name: 'Sensor 4',

      status: 'DEGRADING',

      value: '2.1 σ',

      evidence: '—',

      persistence: 'Monitoring',

      normalizedPosition: [-0.4, -0.5, 0.8],
    },
  ];

  // ====================================================
  // SELECTED SENSOR
  // ====================================================

  const selected = sensors.find((sensor) => sensor.id === selectedSensor);

  // ====================================================
  // PAGE
  // ====================================================

  return (
    <div className="digital-twin-page">
      {/* ================================================
          PAGE HEADER
      ================================================= */}

      <div className="twin-page-header">
        <div>
          <span className="small-label">DIGITAL TWIN MONITORING</span>

          <h2>Engine 5 — 3D Digital Twin</h2>

          <p>Interactive virtual representation of the monitored turbofan engine</p>
        </div>

        <div className="engine-state">
          <span className="warning-dot"></span>
          LATE LIFE STAGE
        </div>
      </div>

      {/* ================================================
          MAIN TWIN LAYOUT
      ================================================= */}

      <div className="twin-layout">
        {/* ==============================================
            3D TURBOFAN PANEL
        ============================================== */}

        <div className="twin-main-panel">
          {/* TOOLBAR */}

          <div className="twin-toolbar">
            <div>
              <strong>TURBOFAN ENGINE</strong>

              <span>Engine 5 — Sketchfab Model</span>
            </div>

            <div className="twin-live">● LIVE MODEL</div>
          </div>

          {/* 3D VIEW */}

          <div className="large-engine">
            <Engine3D
              sensors={sensors}
              selectedSensor={selectedSensor}
              onSensorSelect={setSelectedSensor}
              showSensors={true}
            />

            {/* SENSOR LEGEND */}

            <div className="twin-legend">
              <div>
                <span className="legend-dot healthy"></span>
                Healthy
              </div>

              <div>
                <span className="legend-dot degrading"></span>
                Degrading
              </div>

              <div>
                <span className="legend-dot fault"></span>
                Fault
              </div>
            </div>
          </div>
        </div>

        {/* ==============================================
            SENSOR INFORMATION PANEL
        ============================================== */}

        <div className="twin-side-panel">
          {/* PANEL TITLE */}

          <div className="side-title">SENSOR STATUS</div>

          {/* ============================================
              SELECTED SENSOR DETAILS
          ============================================ */}

          <div className="selected-sensor">
            <div className="selected-sensor-top">
              <div>
                <span>SELECTED SENSOR</span>

                <h3>{selected.name}</h3>
              </div>

              <div
                className={`status-pill ${
                  selected.status === 'FAULT'
                    ? 'status-fault'
                    : selected.status === 'DEGRADING'
                      ? 'status-degrading'
                      : 'status-healthy'
                }`}
              >
                {selected.status}
              </div>
            </div>

            {/* DEVIATION */}

            <div className="sensor-reading">
              <span>Deviation</span>

              <strong>{selected.value}</strong>
            </div>

            {/* EVIDENCE */}

            <div className="sensor-reading">
              <span>Evidence Score</span>

              <strong>{selected.evidence}</strong>
            </div>

            {/* PERSISTENCE */}

            <div className="sensor-reading">
              <span>Persistence</span>

              <strong>{selected.persistence}</strong>
            </div>
          </div>

          {/* ============================================
              ALL SENSORS
          ============================================ */}

          <div className="side-title sensor-list-title">ALL SENSORS</div>

          <div className="sensor-list">
            {sensors.map((sensor) => (
              <div
                key={sensor.id}
                className={`sensor-list-item ${
                  selectedSensor === sensor.id ? 'sensor-list-selected' : ''
                }`}
                onClick={() => setSelectedSensor(sensor.id)}
              >
                {/* STATUS DOT */}

                <span
                  className={`mini-dot ${
                    sensor.status === 'FAULT'
                      ? 'mini-fault'
                      : sensor.status === 'DEGRADING'
                        ? 'mini-degrading'
                        : 'mini-healthy'
                  }`}
                ></span>

                {/* SENSOR NAME + STATUS */}

                <div>
                  <strong>{sensor.name}</strong>

                  <span>{sensor.status}</span>
                </div>

                {/* DEVIATION */}

                <b>{sensor.value}</b>
              </div>
            ))}
          </div>

          {/* ============================================
              INSTRUCTION
          ============================================ */}

          <div className="interaction-note">
            <span>◈</span>
            Click a sensor marker on the 3D engine or select a sensor from the list to inspect its
            condition.
          </div>
        </div>
      </div>

      {/* ================================================
          BOTTOM KPI CARDS
      ================================================= */}

      <div className="twin-bottom-grid">
        <div className="info-box">
          <span>ENGINE STATUS</span>

          <strong>Late Life Stage</strong>
        </div>

        <div className="info-box">
          <span>REMAINING USEFUL LIFE</span>

          <strong>1.16 cycles</strong>
        </div>

        <div className="info-box">
          <span>ACTIVE FAULT</span>

          <strong className="fault-text">sensor_14</strong>
        </div>

        <div className="info-box">
          <span>PERSISTENCE</span>

          <strong>23 cycles</strong>
        </div>
      </div>
    </div>
  );
}
