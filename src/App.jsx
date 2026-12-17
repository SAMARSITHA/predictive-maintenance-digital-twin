import { useEffect, useMemo, useState } from 'react';
import './App.css';
import Engine3D from './Engine3D';

const DATA_URL = '/digital_twin_export_qwen.json';

// The 15 sensors actually used by the model (matches notebook preprocessing)
const SENSOR_FEATURES = [
  'sensor_2',
  'sensor_3',
  'sensor_4',
  'sensor_6',
  'sensor_7',
  'sensor_8',
  'sensor_9',
  'sensor_11',
  'sensor_12',
  'sensor_13',
  'sensor_14',
  'sensor_15',
  'sensor_17',
  'sensor_20',
  'sensor_21',
];

/* =========================================================
   HELPERS
========================================================= */

const firstDefined = (...values) => values.find((value) => value !== undefined && value !== null);

const toNumber = (value, fallback = null) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const formatNumber = (value, digits = 2) => {
  const number = toNumber(value);
  return number === null ? 'N/A' : number.toFixed(digits);
};

/* =========================================================
   STATUS — driven by the notebook's own health.rul_status,
   falling back to RUL thresholds only if that field is missing
========================================================= */

const RUL_STATUS_CLASS = {
  Healthy: 'healthy',
  Warning: 'warning',
  Critical: 'critical',
  'Failure Risk': 'critical',
};

const getStatus = (engine, rul) => {
  const rulStatus = engine?.health?.rul_status;
  if (rulStatus && RUL_STATUS_CLASS[rulStatus]) return RUL_STATUS_CLASS[rulStatus];

  const value = toNumber(rul, 0);
  if (value > 80) return 'healthy';
  if (value > 40) return 'warning';
  return 'critical';
};

const getStatusLabel = (engine, rul) => {
  const rulStatus = engine?.health?.rul_status;
  if (rulStatus) return rulStatus.toUpperCase();
  return getStatus(engine, rul).toUpperCase();
};

const getEngineId = (engine) =>
  firstDefined(engine?.engine_id, engine?.engine, engine?.id, engine?.engineId);

/* =========================================================
   EXTRACT ENGINES
========================================================= */

const extractEngines = (json) => {
  if (!json) return [];

  const raw = json.engines ?? json.engine_records ?? json.data;

  if (Array.isArray(raw)) {
    return raw;
  }

  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([key, value]) => ({
      ...value,
      engine_id: value?.engine_id ?? key,
    }));
  }

  if (json.engine || json.engine_id) {
    return [json];
  }

  return [];
};

/* =========================================================
   SHAP / PERTURBATION
========================================================= */

const getRankingArray = (source) => {
  if (!source) return [];

  if (Array.isArray(source.top_5)) return source.top_5;
  if (Array.isArray(source.top5)) return source.top5;
  if (Array.isArray(source.top_features)) return source.top_features;
  if (Array.isArray(source.top_sensors)) return source.top_sensors;
  if (Array.isArray(source.ranking)) return source.ranking;
  if (Array.isArray(source)) return source;

  if (typeof source === 'object') {
    return Object.entries(source).map(([sensor, value]) => ({ sensor, value }));
  }

  return [];
};

const getRankingSensor = (item) => {
  if (typeof item === 'string') return item;

  return (
    item?.sensor ??
    item?.feature ??
    item?.name ??
    item?.sensor_name ??
    item?.feature_name ??
    item?.featureName ??
    ''
  );
};

const getRankingValue = (item, type) => {
  if (typeof item === 'number') return item;

  if (typeof item === 'string') {
    const number = Number(item);
    return Number.isFinite(number) ? number : null;
  }

  if (!item || typeof item !== 'object') return null;

  let value;

  if (type === 'shap') {
    // digital_twin_export.json uses "mean_abs" for SHAP magnitude
    value =
      item.value ??
      item.mean_abs ??
      item.shap_value ??
      item.mean_abs_shap ??
      item.mean_absolute_shap ??
      item.abs_shap ??
      item.importance ??
      item.score;
  } else {
    // digital_twin_export.json uses "absolute_change" for perturbation sensitivity
    value =
      item.value ??
      item.absolute_change ??
      item.sensitivity ??
      item.perturbation ??
      item.perturbation_sensitivity ??
      item.mean_change ??
      item.mean_abs_change ??
      item.rul_change ??
      item.mean_rul_change ??
      item.importance ??
      item.score;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const normalizeRanking = (source, type) => {
  const array = getRankingArray(source);

  return array
    .map((item) => ({
      sensor: getRankingSensor(item),
      value: getRankingValue(item, type),
    }))
    .filter((item) => item.sensor && item.value !== null && Number.isFinite(item.value))
    .slice(0, 5);
};

/* =========================================================
   RUL — export uses rul.predicted / rul.actual
========================================================= */

const getRul = (engine) =>
  toNumber(
    firstDefined(
      engine?.rul?.predicted,
      engine?.rul?.predicted_rul,
      engine?.rul?.rul_predicted,
      engine?.rul?.rul,
      engine?.rul?.prediction,
      engine?.predicted_rul,
      engine?.rul_prediction,
    ),
    0,
  );

const getActualRul = (engine) =>
  toNumber(firstDefined(engine?.rul?.actual, engine?.rul?.actual_rul, engine?.actual_rul), null);

/* =========================================================
   UNCERTAINTY — export uses uncertainty.lower_95 / upper_95 /
   std / actual_inside_interval (no per-engine PICP exists)
========================================================= */

const getUncertainty = (engine) => {
  const uncertainty = engine?.uncertainty ?? {};

  const lower = toNumber(
    firstDefined(
      uncertainty.lower_95,
      uncertainty.lower,
      uncertainty.lower_bound,
      uncertainty.rul_lower,
      uncertainty.ci_lower,
    ),
  );
  const upper = toNumber(
    firstDefined(
      uncertainty.upper_95,
      uncertainty.upper,
      uncertainty.upper_bound,
      uncertainty.rul_upper,
      uncertainty.ci_upper,
    ),
  );

  return {
    mean: firstDefined(
      uncertainty.std,
      uncertainty.mean,
      uncertainty.mean_uncertainty,
      uncertainty.mc_dropout_std,
      engine?.uncertainty_mean,
    ),
    lower,
    upper,
    intervalWidth: lower !== null && upper !== null ? upper - lower : null,
    insideInterval: uncertainty.actual_inside_interval,
  };
};

/* =========================================================
   RISK / FAULT — export's fault object only has static
   status/source text; the real per-engine signal is the
   top perturbation-sensitive sensor plus health classification
========================================================= */

const getRiskAssessment = (engine) => {
  const fault = engine?.fault ?? {};
  const topSensor =
    engine?.perturbation?.top_5?.[0] ?? engine?.perturbation?.all_sensors?.[0] ?? null;

  return {
    lifeStage: firstDefined(engine?.health?.life_stage, 'N/A'),
    rulStatus: firstDefined(engine?.health?.rul_status, 'N/A'),
    source: firstDefined(fault.source, 'N/A'),
    topSensor: topSensor?.sensor ?? 'N/A',
    topSensorChange: topSensor ? formatNumber(topSensor.absolute_change, 2) : 'N/A',
  };
};

/* =========================================================
   QWEN
========================================================= */

const getExplanation = (engine) => {
  const ai = engine?.ai_explanation ?? {};

  return firstDefined(
    ai.qwen_generated,
    ai.summary,
    ai.explanation,
    ai.text,
    engine?.qwen_generated,
    'No AI-generated explanation is available for this engine.',
  );
};

/* =========================================================
   RANKING PANEL
========================================================= */

function RankingPanel({ title, subtitle, type, ranking }) {
  const maxValue = Math.max(...ranking.map((item) => Math.abs(item.value)), 0.000001);

  return (
    <section className={`panel ranking-panel ${type}-panel`}>
      <div className="ranking-panel-header">
        <div className="ranking-title-area">
          <div className={`ranking-icon ${type}`}>{type === 'shap' ? '✦' : '↗'}</div>

          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
        </div>

        <span className={`ranking-badge ${type}`}>{type === 'shap' ? 'SHAP' : 'SENSITIVITY'}</span>
      </div>

      <div className="ranking-description">
        <span className="description-dot" />
        <span>{type === 'shap' ? 'Prediction contribution' : 'Sensor influence'}</span>
      </div>

      {ranking.length === 0 ? (
        <div className="ranking-empty">No ranking data available.</div>
      ) : (
        <div className="ranking-list">
          {ranking.map((item, index) => {
            const percentage = (Math.abs(item.value) / maxValue) * 100;

            return (
              <div className="ranking-row" key={`${item.sensor}-${index}`}>
                <div className="ranking-index">{String(index + 1).padStart(2, '0')}</div>

                <div className="ranking-main">
                  <div className="ranking-top-line">
                    <span className="sensor-name">{item.sensor}</span>
                    <span className="sensor-value">
                      {type === 'shap' ? item.value.toFixed(4) : item.value.toFixed(3)}
                    </span>
                  </div>

                  <div className="ranking-track">
                    <div className={`ranking-fill ${type}`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* =========================================================
   MAIN APP
========================================================= */

export default function App() {
  const [jsonData, setJsonData] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(DATA_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Could not load digital_twin_export.json');
        }
        return response.json();
      })
      .then((data) => {
        setJsonData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const engines = useMemo(() => extractEngines(jsonData), [jsonData]);
  const selectedEngine = engines[selectedIndex] ?? engines[0] ?? null;
  const datasetLabel = jsonData?.project?.dataset ?? 'NASA C-MAPSS · FD001';

  const rul = getRul(selectedEngine);
  const actualRul = getActualRul(selectedEngine);
  const status = getStatus(selectedEngine, rul);
  const statusLabel = getStatusLabel(selectedEngine, rul);
  const uncertainty = getUncertainty(selectedEngine);
  const risk = getRiskAssessment(selectedEngine);
  const explanation = getExplanation(selectedEngine);

  const shapRanking = normalizeRanking(selectedEngine?.shap, 'shap');
  const perturbationRanking = normalizeRanking(selectedEngine?.perturbation, 'perturbation');

  const sensors = selectedEngine?.sensors ?? {};
  const sensorEntries = Array.isArray(sensors)
    ? sensors.map((item) => [
        item.sensor ?? item.name ?? 'Sensor',
        item.value ?? item.reading ?? 'N/A',
      ])
    : SENSOR_FEATURES.filter((key) => key in sensors).map((key) => [key, sensors[key]]);

  const changeEngine = (direction) => {
    setSelectedIndex((current) => {
      if (engines.length === 0) return 0;
      return (current + direction + engines.length) % engines.length;
    });
  };

  if (loading) {
    return <div className="app-loading">Loading Predictive Maintenance Digital Twin...</div>;
  }

  if (error) {
    return (
      <div className="app-error">
        <h2>Unable to load dashboard</h2>
        <p>{error}</p>
        <p>
          Check that <code>digital_twin_export.json</code> is inside your project's{' '}
          <code>public</code> folder.
        </p>
      </div>
    );
  }

  if (!selectedEngine) {
    return <div className="app-error">No engine records were found in the JSON file.</div>;
  }

  return (
    <div className="app-shell">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">DT</div>
          <div>
            <h2>Digital Twin</h2>
            <span>Predictive Maintenance</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-item active">◈ Dashboard</div>
          <div className="nav-item">▦ Engine Monitoring</div>
          <div className="nav-item">⌁ Sensor Analytics</div>
          <div className="nav-item">✧ Explainable AI</div>
        </nav>

        <div className="sidebar-footer">
          <span className="connection-dot" />
          Dataset Connected
          <small>{datasetLabel}</small>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="eyebrow">PREDICTIVE MAINTENANCE SYSTEM</span>
            <h1>AI Engine Monitoring</h1>
          </div>

          <div className={`state-badge ${status}`}>
            <span className="status-dot" />
            {statusLabel}
          </div>
        </header>

        {/* ENGINE SELECTOR */}
        <section className="engine-selector panel">
          <div>
            <span className="eyebrow">SELECTED ENGINE</span>
            <h2>Engine {getEngineId(selectedEngine) ?? selectedIndex + 1}</h2>
            <p>
              Engine {selectedIndex + 1} of {engines.length} · {datasetLabel}
            </p>
          </div>

          <div className="engine-controls">
            <button className="engine-arrow" onClick={() => changeEngine(-1)}>
              ‹
            </button>
            <span>
              {selectedIndex + 1} / {engines.length}
            </span>
            <button className="engine-arrow" onClick={() => changeEngine(1)}>
              ›
            </button>

            <select
              value={selectedIndex}
              onChange={(event) => setSelectedIndex(Number(event.target.value))}
            >
              {engines.map((engine, index) => (
                <option value={index} key={index}>
                  Engine {getEngineId(engine) ?? index + 1}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* KPI */}
        <section className="kpi-grid">
          <div className="panel kpi-card">
            <span className="kpi-label">PREDICTED RUL</span>
            <strong>{formatNumber(rul, 2)}</strong>
            <small>Remaining useful life · cycles</small>
          </div>

          <div className="panel kpi-card">
            <span className="kpi-label">LIFE STAGE</span>
            <strong>{risk.lifeStage}</strong>
            <small>Degradation stage classification</small>
          </div>

          <div className="panel kpi-card">
            <span className="kpi-label">UNCERTAINTY</span>
            <strong>{formatNumber(uncertainty.mean, 3)}</strong>
            <small>MC Dropout estimate</small>
          </div>

          <div className="panel kpi-card">
            <span className="kpi-label">OPERATIONAL STATUS</span>
            <strong className={`health-status ${status}`}>{statusLabel}</strong>
            <small>Based on predicted RUL</small>
          </div>
        </section>

        {/* DIGITAL TWIN */}
        <section className="twin-grid">
          <div className="panel twin-panel">
            <div className="panel-heading">
              <div>
                <h2>3D Engine Digital Twin</h2>
                <p>Interactive engine visualization</p>
              </div>
              <span className={`state-badge ${status}`}>{statusLabel}</span>
            </div>

            <div className="engine-3d-container">
              <Engine3D selectedSensor={risk.topSensor} />
            </div>

            <div className="twin-footer">
              <span>Engine ID: {getEngineId(selectedEngine) ?? selectedIndex + 1}</span>
              <span>Live JSON State</span>
            </div>
          </div>

          {/* RUL */}
          <div className="panel rul-panel">
            <div className="panel-heading">
              <div>
                <h2>Remaining Useful Life</h2>
                <p>Model prediction and confidence interval</p>
              </div>
            </div>

            <div className="rul-value">
              <strong>{formatNumber(rul, 2)}</strong>
              <span>cycles</span>
            </div>

            <div className="rul-range">
              <div className="range-row">
                <span>Actual RUL (test set)</span>
                <strong>{formatNumber(actualRul, 2)}</strong>
              </div>

              <div className="range-row">
                <span>Lower bound (95%)</span>
                <strong>{formatNumber(uncertainty.lower, 2)}</strong>
              </div>

              <div className="range-row">
                <span>Upper bound (95%)</span>
                <strong>{formatNumber(uncertainty.upper, 2)}</strong>
              </div>

              <div className="range-row">
                <span>Inside 95% interval</span>
                <strong>
                  {uncertainty.insideInterval === true
                    ? 'Yes'
                    : uncertainty.insideInterval === false
                      ? 'No'
                      : 'N/A'}
                </strong>
              </div>
            </div>

            <div className={`maintenance-alert ${status}`}>
              <span className="status-dot" />
              <div>
                <strong>{statusLabel}</strong>
                <p>
                  {status === 'healthy'
                    ? 'Engine is within the healthy RUL range.'
                    : status === 'warning'
                      ? 'Monitor engine condition and plan maintenance.'
                      : 'Critical RUL range. Maintenance inspection is advised.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SENSOR TELEMETRY */}
        <section className="panel telemetry-panel">
          <div className="panel-heading">
            <div>
              <h2>Sensor Telemetry</h2>
              <p>Readings from the 15 sensors used by the model</p>
            </div>
            <span className="ranking-tag">{sensorEntries.length} SENSORS</span>
          </div>

          {sensorEntries.length === 0 ? (
            <p className="empty-state">No sensor readings available.</p>
          ) : (
            <div className="telemetry-grid">
              {sensorEntries.map(([name, rawValue], index) => {
                const value =
                  typeof rawValue === 'object' && rawValue !== null
                    ? firstDefined(
                        rawValue.value,
                        rawValue.reading,
                        rawValue.current_value,
                        JSON.stringify(rawValue),
                      )
                    : rawValue;

                return (
                  <div className="telemetry-item" key={`${name}-${index}`}>
                    <span>{name}</span>
                    <strong>
                      {typeof value === 'number' ? formatNumber(value, 3) : String(value ?? 'N/A')}
                    </strong>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SHAP + PERTURBATION */}
        <section className="explainability-grid">
          <RankingPanel
            title="SHAP Attribution"
            subtitle="Sensors with higher absolute SHAP values have greater attribution to the current RUL prediction."
            type="shap"
            ranking={shapRanking}
          />

          <RankingPanel
            title="Perturbation Sensitivity"
            subtitle="Measures how much predicted RUL changes when individual sensor information is perturbed."
            type="perturbation"
            ranking={perturbationRanking}
          />
        </section>

        {/* RISK ASSESSMENT */}
        <section className="panel fault-panel">
          <div className="panel-heading">
            <div>
              <h2>Fault & Risk Assessment</h2>
              <p>Health classification and sensor-sensitivity evidence for the selected engine</p>
            </div>
          </div>

          <div className="fault-grid">
            <div className="fault-item">
              <span>Life Stage</span>
              <strong>{risk.lifeStage}</strong>
            </div>

            <div className="fault-item">
              <span>RUL Status</span>
              <strong>{risk.rulStatus}</strong>
            </div>

            <div className="fault-item">
              <span>Top Sensitivity Sensor</span>
              <strong>{risk.topSensor}</strong>
            </div>
          </div>

          <p className="fault-description">
            {risk.source}. Sensor {risk.topSensor} shows the largest predicted-RUL sensitivity (
            {'\u0394'}
            {risk.topSensorChange} cycles) based on perturbation analysis.
          </p>
        </section>

        {/* QWEN */}
        <section className="panel qwen-panel">
          <div className="panel-heading">
            <div>
              <h2>AI Explanation</h2>
              <p>Qwen-generated engine condition explanation</p>
            </div>
            <span className="ranking-tag">QWEN 3 · 0.6B</span>
          </div>

          <div className="qwen-terminal">
            <div className="terminal-top">
              <span className="terminal-dot" />
              <span className="terminal-dot" />
              <span className="terminal-dot" />
              <span>AI_ENGINE_ANALYSIS</span>
            </div>

            <div className="qwen-text">
              {typeof explanation === 'string' ? explanation : JSON.stringify(explanation, null, 2)}
            </div>
          </div>
        </section>

        <footer className="dashboard-footer">
          Uncertainty-Aware Explainable Digital Twin · {datasetLabel}
        </footer>
      </main>
    </div>
  );
}
