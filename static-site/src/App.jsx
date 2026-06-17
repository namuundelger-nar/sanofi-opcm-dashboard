import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Tabs, Tab } from 'react-bootstrap';

import Navbar from './components/Navbar.jsx';
import ChatbotModal from './components/ChatbotModal.jsx';
import Sidebar from './components/Sidebar.jsx';
import CapacityTab from './components/CapacityTab.jsx';
import FinancialTab from './components/FinancialTab.jsx';
import DataManagementTab from './components/DataManagementTab.jsx';
import Footer from './components/Footer.jsx';
import generateSyntheticData from './data/generateSyntheticData.js';

export default function App() {
  // ---- Core Application State ----
  const [data, setData] = useState(() => generateSyntheticData(500));
  const [dataStatus, setDataStatus] = useState('Default Data Loaded');
  const [dataStatusVariant, setDataStatusVariant] = useState('success');

  // ---- Filter State ----
  // Derive initial selections from data
  const allRegions = useMemo(() => {
    return [...new Set(data.map((d) => d.Region))].sort();
  }, [data]);

  const allTAs = useMemo(() => {
    return [...new Set(data.map((d) => d.Therapeutic_Area))].sort();
  }, [data]);

  const [selectedRegions, setSelectedRegions] = useState([]);
  const [selectedTAs, setSelectedTAs] = useState([]);

  // When data changes, select all filters by default
  useEffect(() => {
    setSelectedRegions(allRegions);
  }, [allRegions]);

  useEffect(() => {
    setSelectedTAs(allTAs);
  }, [allTAs]);

  // ---- Chatbot Modal State ----
  const [showHelp, setShowHelp] = useState(false);

  // ---- Active Tab ----
  const [activeTab, setActiveTab] = useState('tab-2');

  // ---- Data Management Handler ----
  const handleDataLoaded = (newData, statusLabel, statusVariant) => {
    setData(newData);
    setDataStatus(statusLabel);
    setDataStatusVariant(statusVariant);
  };

  return (
    <div style={{ backgroundColor: '#f4f6f9', minHeight: '100vh' }}>
      <Navbar onOpenHelp={() => setShowHelp(true)} />
      <ChatbotModal show={showHelp} onHide={() => setShowHelp(false)} />

      <Container fluid className="px-4">
        <Row>
          {/* Sidebar */}
          <Col md={3} className="mb-4">
            <Sidebar
              data={data}
              selectedRegions={selectedRegions}
              setSelectedRegions={setSelectedRegions}
              selectedTAs={selectedTAs}
              setSelectedTAs={setSelectedTAs}
              dataStatus={dataStatus}
              dataStatusVariant={dataStatusVariant}
            />
          </Col>

          {/* Main Content */}
          <Col md={9}>
            <Tabs
              id="main-tabs"
              activeKey={activeTab}
              onSelect={(k) => setActiveTab(k)}
              className="mb-3"
            >
              <Tab eventKey="tab-1" title="Capacity Management">
                <CapacityTab
                  data={data}
                  selectedRegions={selectedRegions}
                  selectedTAs={selectedTAs}
                />
              </Tab>
              <Tab eventKey="tab-2" title="Financial Distribution & DCF Model">
                <FinancialTab
                  data={data}
                  selectedRegions={selectedRegions}
                  selectedTAs={selectedTAs}
                />
              </Tab>
              <Tab eventKey="tab-3" title="Data Management">
                <DataManagementTab onDataLoaded={handleDataLoaded} />
              </Tab>
            </Tabs>
          </Col>
        </Row>
      </Container>

      <Footer />
    </div>
  );
}
