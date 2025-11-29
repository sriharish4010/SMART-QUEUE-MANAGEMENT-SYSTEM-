import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    // Only connect if user is logged in
    if (!user) {
      return;
    }

    // Initialize socket connection
    const newSocket = io('http://localhost:5000', {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling'],
      withCredentials: true
    });

    newSocket.on('connect', () => {
      setConnected(true);

      // Join appropriate room based on user role
      if (user.role === 'patient') {
        newSocket.emit('join-patient-room', user.id);
      } else if (user.role === 'doctor') {
        newSocket.emit('join-doctor-room', user.id);
      }
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
    });

    // Listen for patient arrival notifications (for doctors)
    newSocket.on('patient-arrived', (data) => {
      addNotification({
        type: 'patient-arrival',
        title: 'Patient Arrived',
        message: `${data.patientName} (Token #${data.tokenNumber}) has arrived at the hospital`,
        data,
        timestamp: new Date()
      });
    });

    // Listen for queue updates (for patients)
    newSocket.on('queue-update', (data) => {
      addNotification({
        type: 'queue-update',
        title: 'Queue Position Updated',
        message: `You are now #${data.position} in the queue`,
        data,
        timestamp: new Date()
      });
    });

    // Listen for "Your Turn" notifications (for patients)
    newSocket.on('your-turn', (data) => {
      addNotification({
        type: 'your-turn',
        title: "🎉 IT'S YOUR TURN!",
        message: `Dr. ${data.doctorName} is ready to see you now (Token #${data.tokenNumber})`,
        data,
        timestamp: new Date(),
        urgent: true
      });

      // Play notification sound
      playNotificationSound();
    });

    // Listen for patient location updates (for doctors)
    newSocket.on('patient-location-update', (data) => {
      // This can be handled by individual components
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [user]);

  const addNotification = (notification) => {
    setNotifications((prev) => [notification, ...prev].slice(0, 50)); // Keep last 50 notifications
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const removeNotification = (index) => {
    setNotifications((prev) => prev.filter((_, i) => i !== index));
  };

  const playNotificationSound = () => {
    // Create a simple beep sound using Web Audio API
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  };

  const emitLocationUpdate = (data) => {
    if (socket && connected) {
      socket.emit('update-location', data);
    }
  };

  const value = {
    socket,
    connected,
    notifications,
    addNotification,
    clearNotifications,
    removeNotification,
    emitLocationUpdate
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};
