import { useEffect, useState } from 'react';

function App() {
  const [bins, setBins] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [wasteTypes, setWasteTypes] = useState([]);
  const [bhopalStats, setBhopalStats] = useState(null);
  const [bhopalZones, setBhopalZones] = useState([]);
  const [bhopalAreas, setBhopalAreas] = useState([]);
  const [locationGuidance, setLocationGuidance] = useState(null);
  const [location, setLocation] = useState('');
  const [fill, setFill] = useState(0);
  const [selectedWasteTypes, setSelectedWasteTypes] = useState([]);
  const [reportedBy, setReportedBy] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success', 'error', 'loading'
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchBins = async () => {
    try {
      const response = await fetch('/api/bins');
      const data = await response.json();
      setBins(data);
    } catch (error) {
      setMessage('Unable to load bin data.');
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await fetch('/api/recommendations');
      const data = await response.json();
      setRecommendations(data.recommendations);
    } catch (error) {
      console.error('Unable to load recommendations.');
    }
  };

  const fetchWasteTypes = async () => {
    try {
      const response = await fetch('/api/waste-types');
      const data = await response.json();
      setWasteTypes(data);
    } catch (error) {
      console.error('Unable to load waste types.');
    }
  };

  const fetchBhopalStats = async () => {
    try {
      const response = await fetch('/api/bhopal/stats');
      const data = await response.json();
      setBhopalStats(data);
    } catch (error) {
      console.error('Unable to load Bhopal statistics.');
    }
  };

  const fetchBhopalZones = async () => {
    try {
      const response = await fetch('/api/bhopal/zones');
      const data = await response.json();
      setBhopalZones(data.zones);
    } catch (error) {
      console.error('Unable to load Bhopal zones.');
    }
  };

  const fetchBhopalAreas = async () => {
    try {
      const response = await fetch('/api/bhopal/areas');
      const data = await response.json();
      setBhopalAreas(data.areas);
      setLocationGuidance(data.guidance);
    } catch (error) {
      console.error('Unable to load Bhopal areas.');
    }
  };

  const handleLocationChange = (value) => {
    setLocation(value);
    if (value.length > 0) {
      const suggestions = bhopalAreas
        .filter(area =>
          area.name.toLowerCase().includes(value.toLowerCase()) ||
          area.landmarks.toLowerCase().includes(value.toLowerCase()) ||
          area.zone.toLowerCase().includes(value.toLowerCase())
        )
        .map(area => `${area.name} (${area.zone})`)
        .slice(0, 8); // Limit to 8 suggestions
      setLocationSuggestions(suggestions);
      setShowSuggestions(true);
    } else {
      setLocationSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const selectLocationSuggestion = (suggestion) => {
    setLocation(suggestion);
    setShowSuggestions(false);
  };

  const fetchAnalytics = async () => {
    try {
      const response = await fetch('/api/analytics');
      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error('Unable to load analytics.');
    }
  };

  useEffect(() => {
    fetchBins();
    fetchRecommendations();
    fetchAnalytics();
    fetchWasteTypes();
    fetchBhopalStats();
    fetchBhopalZones();
    fetchBhopalAreas();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('Submitting your report...');
    setMessageType('loading');
    setIsSubmitting(true);

    const payload = {
      location,
      fill: Number(fill),
      reportedBy: reportedBy || 'Anonymous',
      wasteTypes: JSON.stringify(selectedWasteTypes)
    };

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Report submission failed');
        setMessageType('error');
        setIsSubmitting(false);
        return;
      }

      setMessage('✅ Report submitted successfully!');
      setMessageType('success');
      setIsSubmitting(false);
      
      // Reset form after 2 seconds
      setTimeout(() => {
        setLocation('');
        setFill(0);
        setSelectedWasteTypes([]);
        setReportedBy('');
        setMessage('');
        setMessageType('');
      }, 2000);
      
      // Refresh data
      fetchBins();
      fetchRecommendations();
      fetchAnalytics();
      fetchBhopalStats();
    } catch (error) {
      setMessage('❌ Report submission failed: ' + error.message);
      setMessageType('error');
      setIsSubmitting(false);
    }
  };

  const handleWasteTypeChange = (wasteTypeId) => {
    setSelectedWasteTypes(prev =>
      prev.includes(wasteTypeId)
        ? prev.filter(id => id !== wasteTypeId)
        : [...prev, wasteTypeId]
    );
  };

  return (
    <div className="page">
      <header>
        <h1>Smart Waste Management</h1>
        <p>Monitor waste bin status and submit pickup reports.</p>
      </header>

      <main>
        {message && (
          <div className={`message-banner message-${messageType}`}>
            <p>{message}</p>
            {isSubmitting && <div className="spinner"></div>}
          </div>
        )}

        <section className="panel report-panel">
          <h2>📝 Submit Waste Report</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <label>
                Location in Bhopal
                <div className="location-input-container">
                  <input
                    type="text"
                    value={location}
                    onChange={(event) => handleLocationChange(event.target.value)}
                    required
                    placeholder="Start typing a location..."
                    disabled={isSubmitting}
                  />
                  {showSuggestions && locationSuggestions.length > 0 && (
                    <div className="suggestions-dropdown">
                      {locationSuggestions.map((suggestion, index) => (
                        <div
                          key={index}
                          className="suggestion-item"
                          onClick={() => selectLocationSuggestion(suggestion)}
                        >
                          {suggestion}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </label>
              <label>
                Fill Level (%)
                <input
                  type="number"
                  value={fill}
                  onChange={(event) => setFill(event.target.value)}
                  min="0"
                  max="100"
                  required
                  disabled={isSubmitting}
                />
              </label>
            </div>

            <label>
              Waste Types
              <div className="waste-types">
                {wasteTypes.map(wasteType => (
                  <label key={wasteType._id} className="waste-type-option">
                    <input
                      type="checkbox"
                      checked={selectedWasteTypes.includes(wasteType._id)}
                      onChange={() => handleWasteTypeChange(wasteType._id)}
                      disabled={isSubmitting}
                    />
                    <span className="waste-icon">{wasteType.icon}</span>
                    {wasteType.name}
                  </label>
                ))}
              </div>
            </label>

            <label>
              Reported By
              <input
                type="text"
                value={reportedBy}
                onChange={(event) => setReportedBy(event.target.value)}
                placeholder="Your name (optional)"
                disabled={isSubmitting}
              />
            </label>

            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? '⏳ Submitting...' : '📤 Submit Report'}
            </button>
          </form>
        </section>

        <section className="panel">
          <h2>Bin Overview</h2>
          <div className="grid">
            {bins.map((bin) => (
              <article key={bin.id} className={`card ${bin.status.replace(/\s+/g, '').toLowerCase()}`}>
                <h3>{bin.location}</h3>
                <p>Fill Level: {bin.fill}%</p>
                <p>Predicted: {bin.predictedFill}%</p>
                <p>Status: {bin.status}</p>
                {bin.anomaly && <p className="anomaly">⚠️ Anomaly Detected</p>}
                <p>Updated: {new Date(bin.lastUpdated).toLocaleString()}</p>
              </article>
            ))}
            {bins.length === 0 && <p>Loading bins...</p>}
          </div>
        </section>

        {recommendations.length > 0 && (
          <section className="panel">
            <h2>AI Recommendations</h2>
            <ul className="recommendations">
              {recommendations.map((rec, index) => (
                <li key={index}>
                  <strong>Bin {rec.binId}:</strong> {rec.action} - {rec.reason}
                </li>
              ))}
            </ul>
          </section>
        )}

        {analytics && (
          <section className="panel">
            <h2>System Analytics</h2>
            <div className="analytics">
              <div className="stat">
                <span className="stat-number">{analytics.summary.totalBins}</span>
                <span className="stat-label">Total Bins</span>
              </div>
              <div className="stat">
                <span className="stat-number">{analytics.summary.criticalBins}</span>
                <span className="stat-label">Critical</span>
              </div>
              <div className="stat">
                <span className="stat-number">{analytics.summary.avgFill}%</span>
                <span className="stat-label">Avg Fill</span>
              </div>
              <div className="stat">
                <span className="stat-number">{analytics.summary.anomalies}</span>
                <span className="stat-label">Anomalies</span>
              </div>
            </div>
          </section>
        )}

        {bhopalStats && (
          <section className="panel">
            <h2>🏛️ Bhopal City Overview</h2>
            <div className="bhopal-stats">
              <div className="stat">
                <span className="stat-number">{bhopalStats.totalBins}</span>
                <span className="stat-label">Smart Bins</span>
              </div>
              <div className="stat">
                <span className="stat-number">{bhopalStats.population.toLocaleString()}</span>
                <span className="stat-label">Population</span>
              </div>
              <div className="stat">
                <span className="stat-number">{bhopalStats.wasteGeneration}</span>
                <span className="stat-label">Daily Waste</span>
              </div>
              <div className="stat">
                <span className="stat-number">{bhopalStats.area}</span>
                <span className="stat-label">Area</span>
              </div>
            </div>
            <div className="zones">
              <h3>Active Zones:</h3>
              <div className="zone-list">
                {Object.keys(bhopalStats.zones).map(zone => (
                  <span key={zone} className="zone-tag">
                    {zone} ({bhopalStats.zones[zone].totalBins} bins)
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {bhopalZones.length > 0 && (
          <section className="panel">
            <h2>📍 Bhopal Locations</h2>
            <div className="bhopal-zones">
              <p>Available locations in Bhopal for waste reporting:</p>
              <div className="zone-grid">
                {bhopalZones.map((zone, index) => (
                  <div key={index} className="zone-item">
                    {zone}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {bhopalAreas.length > 0 && locationGuidance && (
          <section className="panel">
            <h2>📍 Bhopal Areas Guide</h2>
            <div className="location-guide">
              <div className="guide-section">
                <h3>{locationGuidance.title}</h3>
                <div className="guide-steps">
                  {locationGuidance.steps.map((step, index) => (
                    <div key={index} className="guide-step">
                      <span className="step-number">{index + 1}</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="guide-section">
                <h3>💡 Helpful Tips</h3>
                <ul className="guide-tips">
                  {locationGuidance.tips.map((tip, index) => (
                    <li key={index}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div className="areas-list">
                <h3>Popular Areas in Bhopal</h3>
                <div className="areas-grid">
                  {bhopalAreas.map((area, index) => (
                    <div key={index} className="area-card">
                      <div className="area-name">{area.name}</div>
                      <div className="area-zone">{area.zone}</div>
                      <div className="area-landmarks">{area.landmarks}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}

export default App;
