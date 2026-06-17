import React, { useState, useRef, useEffect } from 'react';
import { Modal, Form, Button, InputGroup } from 'react-bootstrap';

function getBotResponse(input) {
  const text = input.toLowerCase().trim();

  if (/hello|hi\b/.test(text)) {
    return (
      "Hello! 👋 I'm the OPCM Virtual Advisor. I can help you understand key " +
      "financial concepts used in this dashboard — ask me about WACC, NPV, FTEs, " +
      "or how to upload your own data."
    );
  }

  if (/wacc|discount/.test(text)) {
    return (
      "📊 WACC (Weighted Average Cost of Capital) is Sanofi's blended cost to borrow " +
      "money. It combines the cost of equity and the cost of debt, weighted by how " +
      "much of each the company uses. In this dashboard, WACC serves as the hurdle " +
      "rate used to discount future cash flows back to today's dollars."
    );
  }

  if (/fte/.test(text)) {
    return (
      "👤 FTE (Full-Time Equivalent) standardises headcount — 1 FTE equals one " +
      "full-time worker for a year. To forecast cash burn, multiply the number of " +
      "FTEs by the blended labour rate. This gives you the personnel cost component " +
      "of your project budget."
    );
  }

  if (/npv|dcf|value/.test(text)) {
    return (
      "💰 NPV (Net Present Value) is calculated via a Discounted Cash Flow (DCF) " +
      "analysis. It takes future budget requirements for each project year and " +
      "discounts them back to present value using the WACC. A positive NPV means " +
      "the project is expected to create value above the cost of capital."
    );
  }

  if (/upload|data|csv/.test(text)) {
    return (
      "📁 You can upload your own dataset via the Data Management tab. The dashboard " +
      "accepts CSV files. Once uploaded, all charts and tables will automatically " +
      "refresh to reflect your custom data. You can also switch back to the default " +
      "or synthetic datasets at any time."
    );
  }

  if (/namuuna|hire me|secret/.test(text)) {
    return (
      "🎉 Easter egg unlocked! This dashboard was built by Namuuna — a developer " +
      "who combines finance domain expertise with modern web engineering. If you're " +
      "hiring, you already know where to find her! 🚀"
    );
  }

  return (
    "🤔 I'm not sure about that one. I'm currently programmed to help with:\n" +
    "• WACC & discount rates\n" +
    "• NPV / DCF valuation\n" +
    "• FTE & headcount planning\n" +
    "• Data uploads & CSV management\n\n" +
    "Try asking about one of those topics!"
  );
}

export default function ChatbotModal({ show, onHide }) {
  const [chatHistory, setChatHistory] = useState([
    {
      sender: 'bot',
      text: "Welcome! 👋 I'm the OPCM Virtual Advisor. Ask me about WACC, NPV, FTEs, or data uploads.",
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    const userMessage = { sender: 'user', text: trimmed };
    const botMessage = { sender: 'bot', text: getBotResponse(trimmed) };

    setChatHistory((prev) => [...prev, userMessage, botMessage]);
    setInputValue('');
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header
        closeButton
        style={{ backgroundColor: '#0d6efd', color: '#fff' }}
      >
        <Modal.Title>💬 OPCM Virtual Advisor</Modal.Title>
      </Modal.Header>

      <Modal.Body style={{ maxHeight: '400px', overflowY: 'auto', backgroundColor: '#f8f9fa' }}>
        {chatHistory.map((msg, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: '10px',
            }}
          >
            <div
              style={{
                maxWidth: '75%',
                padding: '10px 14px',
                borderRadius: '12px',
                whiteSpace: 'pre-line',
                fontSize: '0.9rem',
                lineHeight: '1.45',
                ...(msg.sender === 'user'
                  ? {
                      backgroundColor: '#0d6efd',
                      color: '#fff',
                      borderBottomRightRadius: '4px',
                    }
                  : {
                      backgroundColor: '#fff',
                      color: '#212529',
                      border: '1px solid #dee2e6',
                      borderBottomLeftRadius: '4px',
                    }),
              }}
            >
              {msg.text}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </Modal.Body>

      <Modal.Footer style={{ padding: '12px 16px' }}>
        <Form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <InputGroup>
            <Form.Control
              type="text"
              placeholder="Ask about WACC, NPV, FTEs, uploads…"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              autoFocus
            />
            <Button type="submit" variant="primary">
              Send
            </Button>
          </InputGroup>
        </Form>
      </Modal.Footer>
    </Modal>
  );
}
