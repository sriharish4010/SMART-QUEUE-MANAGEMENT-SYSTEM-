import React, { useState, useEffect } from 'react';

const CurrentTime = ({ showSeconds = true, className = "" }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      ...(showSeconds && { second: '2-digit' })
    });
  };

  return (
    <span className={`font-mono ${className}`}>
      {formatTime(currentTime)}
    </span>
  );
};

export default CurrentTime;