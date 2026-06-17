import React, { useState } from 'react';
import { Container, Row, Col, Alert } from 'react-bootstrap';

export default function Footer() {
  const [clicks, setClicks] = useState(0);
  const [showEgg, setShowEgg] = useState(false);

  const handleClick = () => {
    const next = clicks + 1;
    setClicks(next);
    if (next >= 5) {
      setShowEgg(true);
    }
  };

  return (
    <>
      <footer className="mt-5 border-top bg-white">
        <Container>
          <Row className="justify-content-between align-items-center py-3">
            <Col xs="auto">
              <span
                className="text-muted small"
                style={{ cursor: 'pointer' }}
                onClick={handleClick}
              >
                Developed for Sanofi OPCM Trainee Application
              </span>
            </Col>
          </Row>
        </Container>
      </footer>

      {showEgg && (
        <Alert
          variant="success"
          dismissible
          onClose={() => setShowEgg(false)}
          className="position-fixed bottom-0 end-0 m-4 shadow-lg"
          style={{ zIndex: 9999 }}
        >
          <Alert.Heading className="fw-bold">🎉 Easter Egg Found! 🎉</Alert.Heading>
          <p>You clicked the footer 5 times!</p>
          <hr />
          <p className="mb-0 fw-bold">
            Secret Message: Namuuna is the ultimate candidate for the Data Analyses &amp;
            Application Development Trainee role. Hire her!
          </p>
        </Alert>
      )}
    </>
  );
}
