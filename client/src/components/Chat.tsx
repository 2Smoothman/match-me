import React from "react";
import Navigation from "./Navigation";
import "./Chat.css";

const Chat: React.FC = () => {
  return (
    <div className="chat-page">
      <Navigation />
      <div className="page-content">
        <h1>Chat</h1>
        <p>Chat feature coming soon...</p>
      </div>
    </div>
  );
};

export default Chat;
