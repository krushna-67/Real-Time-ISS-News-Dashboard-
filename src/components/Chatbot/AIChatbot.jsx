import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Trash2, Bot } from 'lucide-react';
import { HfInference } from '@huggingface/inference';
import { toast } from 'react-toastify';
import './AIChatbot.css';

const HF_TOKEN = import.meta.env.VITE_AI_TOKEN;
const hf = new HfInference(HF_TOKEN);
const CHAT_STORAGE_KEY = 'aeronews_chat_history';

const AIChatbot = ({ dashboardContext }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(CHAT_STORAGE_KEY);
    if (saved) {
      setMessages(JSON.parse(saved));
    } else {
      setMessages([
        { role: 'assistant', content: 'Hello! I am your AeroNews Dashboard Assistant. I can answer questions strictly based on the ISS live data and the latest news articles visible on your dashboard. How can I help you today?' }
      ]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const clearChat = () => {
    const defaultMsg = [{ role: 'assistant', content: 'Chat history cleared. How can I help you?' }];
    setMessages(defaultMsg);
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(defaultMsg));
    toast.info('Chat history cleared');
  };

  const generatePrompt = (userMessage) => {
    // Inject dashboard context
    const speed = dashboardContext?.speedHistory?.[dashboardContext.speedHistory.length - 1]?.speed || 'Unknown';
    const newsSummary = dashboardContext?.newsData?.slice(0, 5).map(n => `- ${n.title} (Source: ${n.source})`).join('\n') || 'No news available';
    
    const systemPrompt = `[INST] You are a strict dashboard assistant. You MUST ONLY answer using the following dashboard data. DO NOT use external knowledge. DO NOT guess. If the answer is not in the data below, say "I can only answer based on the dashboard data, and I don't have that information."

DASHBOARD DATA:
- Current ISS Speed: ${speed} km/h
- Number of News Articles: ${dashboardContext?.newsData?.length || 0}
- Latest News Headlines:
${newsSummary}

User question: ${userMessage} [/INST]`;
    return systemPrompt;
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input.trim() };
    const newMessages = [...messages, userMessage];
    
    // Keep only last 30 messages
    const trimmedMessages = newMessages.length > 30 ? newMessages.slice(newMessages.length - 30) : newMessages;
    
    setMessages(trimmedMessages);
    setInput('');
    setIsTyping(true);

    if (!HF_TOKEN || HF_TOKEN === 'your_huggingface_KEY') {
      setIsTyping(false);
      toast.error('Hugging Face API Token is missing or invalid.');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error: Hugging Face API token is missing in the environment variables. Please check your .env file.' }]);
      return;
    }

    try {
      const prompt = generatePrompt(userMessage.content);
      
      const response = await hf.textGeneration({
        model: 'mistralai/Mistral-7B-Instruct-v0.2',
        inputs: prompt,
        parameters: {
          max_new_tokens: 200,
          temperature: 0.1, // Low temp for strict adherence
          return_full_text: false,
        }
      });

      const aiContent = response.generated_text.trim();
      setMessages(prev => {
        const updated = [...prev, { role: 'assistant', content: aiContent }];
        return updated.length > 30 ? updated.slice(updated.length - 30) : updated;
      });

    } catch (error) {
      console.error('AI Error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error connecting to the AI model. Please try again later.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="chatbot-container">
      {isOpen && (
        <div className="chatbot-window">
          <div className="chat-header">
            <div className="chat-title">
              <Bot size={20} /> AI Assistant
            </div>
            <div className="chat-actions">
              <button onClick={clearChat} className="chat-action-btn" title="Clear Chat">
                <Trash2 size={16} />
              </button>
              <button onClick={() => setIsOpen(false)} className="chat-action-btn" title="Close Chat">
                <X size={18} />
              </button>
            </div>
          </div>
          
          <div className="chat-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`message ${msg.role === 'user' ? 'user' : 'ai'}`}>
                {msg.content}
              </div>
            ))}
            {isTyping && (
              <div className="message ai typing-indicator">
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input-area" onSubmit={handleSend}>
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about ISS or News..."
            />
            <button type="submit" className="send-btn" disabled={!input.trim() || isTyping}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      <button className="chatbot-toggle" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>
    </div>
  );
};

export default AIChatbot;
