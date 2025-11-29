import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';

function MessageMonitoring() {
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, sms, email, notification
  const [searchTerm, setSearchTerm] = useState('');
  const [showSendModal, setShowSendModal] = useState(false);
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [sendForm, setSendForm] = useState({
    type: 'sms',
    recipient: '',
    subject: '',
    content: ''
  });
  const [sending, setSending] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    sms: 0,
    email: 0,
    notification: 0,
    delivered: 0,
    failed: 0
  });

  useEffect(() => {
    fetchMessages();
    fetchPatients();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchMessages, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchPatients = async () => {
    try {
      const response = await api.get('/patient/auth');
      console.log('Fetched patients:', response.data);
      setPatients(response.data || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
      console.error('Error details:', error.response?.data);
    }
  };

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/messages');
      const data = response.data || [];
      setMessages(data);
      
      // Calculate stats
      const stats = {
        total: data.length,
        sms: data.filter(m => m.type === 'sms').length,
        email: data.filter(m => m.type === 'email').length,
        notification: data.filter(m => m.type === 'notification').length,
        delivered: data.filter(m => m.status === 'delivered' || m.status === 'sent').length,
        failed: data.filter(m => m.status === 'failed').length
      };
      setStats(stats);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMessages = messages
    .filter(msg => filter === 'all' || msg.type === filter)
    .filter(msg => 
      searchTerm === '' || 
      msg.recipient?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      msg.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      msg.subject?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const getStatusBadge = (status) => {
    const badges = {
      sent: 'bg-green-100 text-green-800',
      delivered: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-red-100 text-red-800',
      queued: 'bg-blue-100 text-blue-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getTypeIcon = (type) => {
    const icons = {
      sms: '📱',
      email: '📧',
      notification: '🔔'
    };
    return icons[type] || '📨';
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const resendMessage = async (messageId) => {
    if (!window.confirm('Resend this message?')) return;
    
    try {
      setLoading(true);
      const response = await api.post(`/admin/messages/${messageId}/resend`);
      
      if (response.data.success) {
        alert('✅ Message resent successfully!');
      } else {
        alert(`⚠️ Failed to resend: ${response.data.error || 'Unknown error'}`);
      }
      
      fetchMessages();
    } catch (error) {
      console.error('Error resending message:', error);
      alert(`❌ Failed to resend message: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePatientSelect = (e) => {
    const patientId = e.target.value;
    setSelectedPatient(patientId);
    
    if (patientId) {
      const patient = patients.find(p => p._id === patientId);
      if (patient) {
        setSendForm({
          ...sendForm,
          recipient: sendForm.type === 'sms' ? patient.phone : patient.email
        });
      }
    } else {
      setSendForm({
        ...sendForm,
        recipient: ''
      });
    }
  };

  const handleTypeChange = (type) => {
    setSendForm({ ...sendForm, type });
    
    // Update recipient based on selected patient and new type
    if (selectedPatient) {
      const patient = patients.find(p => p._id === selectedPatient);
      if (patient) {
        setSendForm({
          ...sendForm,
          type,
          recipient: type === 'sms' ? patient.phone : patient.email
        });
      }
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!sendForm.recipient || !sendForm.content) {
      alert('Please fill in all required fields');
      return;
    }

    if (sendForm.type === 'email' && !sendForm.subject) {
      alert('Email subject is required');
      return;
    }

    setSending(true);
    try {
      await api.post('/admin/messages/send', sendForm);
      alert('✅ Message sent successfully!');
      setShowSendModal(false);
      setSelectedPatient('');
      setSendForm({
        type: 'sms',
        recipient: '',
        subject: '',
        content: ''
      });
      fetchMessages();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message: ' + (error.response?.data?.message || error.message));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold text-gray-800">{t('messageMonitoring')}</h3>
        <div className="flex space-x-2">
          <button
            onClick={() => {
              setShowSendModal(true);
              if (patients.length === 0) {
                fetchPatients();
              }
            }}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>{t('sendMessage')}</span>
          </button>
          <button
            onClick={fetchMessages}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>{t('refresh')}</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-6 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
          <p className="text-gray-600 text-sm">{t('totalMessages')}</p>
          <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-purple-500">
          <p className="text-gray-600 text-sm">{t('sms')}</p>
          <p className="text-2xl font-bold text-gray-800">{stats.sms}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-indigo-500">
          <p className="text-gray-600 text-sm">{t('emails')}</p>
          <p className="text-2xl font-bold text-gray-800">{stats.email}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-pink-500">
          <p className="text-gray-600 text-sm">{t('notifications')}</p>
          <p className="text-2xl font-bold text-gray-800">{stats.notification}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-green-500">
          <p className="text-gray-600 text-sm">{t('delivered')}</p>
          <p className="text-2xl font-bold text-gray-800">{stats.delivered}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-red-500">
          <p className="text-gray-600 text-sm">{t('failed')}</p>
          <p className="text-2xl font-bold text-gray-800">{stats.failed}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder={t('searchByRecipient')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2">
            {['all', 'sms', 'email', 'notification'].map(type => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`px-4 py-2 rounded-lg capitalize font-medium transition-colors ${
                  filter === type
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {t(type)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">{t('noMessagesFound')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recipient</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject/Content</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredMessages.map((message) => (
                  <tr key={message._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">
                      <span className="text-2xl">{getTypeIcon(message.type)}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-800">
                      <div>
                        <p className="font-medium">{message.recipient}</p>
                        {message.recipientName && (
                          <p className="text-gray-500 text-xs">{message.recipientName}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <div className="max-w-md">
                        {message.subject && (
                          <p className="font-medium text-gray-800">{message.subject}</p>
                        )}
                        <p className="truncate">{message.content}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusBadge(message.status)}`}>
                        {message.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatTimestamp(message.sentAt || message.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {message.status === 'failed' && (
                        <button
                          onClick={() => resendMessage(message._id)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Resend
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Info */}
      {filteredMessages.length > 0 && (
        <div className="text-center text-gray-600 text-sm">
          Showing {filteredMessages.length} of {messages.length} messages
        </div>
      )}

      {/* Send Message Modal */}
      {showSendModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 rounded-t-lg">
              <h3 className="text-2xl font-bold text-white">📨 Send New Message</h3>
            </div>
            
            <form onSubmit={handleSendMessage} className="p-6 space-y-4">
              {/* Patient Selection */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">Select Patient</label>
                <select
                  value={selectedPatient}
                  onChange={handlePatientSelect}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="">-- Select a patient or enter manually --</option>
                  {patients.length === 0 ? (
                    <option disabled>Loading patients...</option>
                  ) : (
                    patients.map(patient => (
                      <option key={patient._id} value={patient._id}>
                        {patient.name} - {patient.phone} - {patient.email}
                      </option>
                    ))
                  )}
                </select>
                {patients.length > 0 && (
                  <p className="text-xs text-gray-500 mt-1">{patients.length} patient(s) available</p>
                )}
              </div>

              {/* Message Type */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">Message Type *</label>
                <div className="flex space-x-4">
                  {['sms', 'email'].map(type => (
                    <label key={type} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        value={type}
                        checked={sendForm.type === type}
                        onChange={(e) => handleTypeChange(e.target.value)}
                        className="w-4 h-4 text-green-600"
                      />
                      <span className="capitalize">{type === 'sms' ? '📱 SMS' : '📧 Email'}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Recipient */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  {sendForm.type === 'sms' ? 'Phone Number *' : 'Email Address *'}
                </label>
                <input
                  type={sendForm.type === 'sms' ? 'tel' : 'email'}
                  value={sendForm.recipient}
                  onChange={(e) => setSendForm({ ...sendForm, recipient: e.target.value })}
                  placeholder={sendForm.type === 'sms' ? '+1234567890' : 'user@example.com'}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>

              {/* Subject (Email only) */}
              {sendForm.type === 'email' && (
                <div>
                  <label className="block text-gray-700 font-medium mb-2">Subject *</label>
                  <input
                    type="text"
                    value={sendForm.subject}
                    onChange={(e) => setSendForm({ ...sendForm, subject: e.target.value })}
                    placeholder="Enter email subject"
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>
              )}

              {/* Content */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Message Content *
                </label>
                <textarea
                  value={sendForm.content}
                  onChange={(e) => setSendForm({ ...sendForm, content: e.target.value })}
                  placeholder={sendForm.type === 'sms' 
                    ? 'Enter SMS message (keep it concise)' 
                    : 'Enter email content (supports HTML)'}
                  rows={sendForm.type === 'sms' ? 4 : 8}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
                {sendForm.type === 'sms' && (
                  <p className="text-sm text-gray-500 mt-1">
                    Characters: {sendForm.content.length} {sendForm.content.length > 160 && '(Multiple SMS will be sent)'}
                  </p>
                )}
              </div>

              {/* Buttons */}
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowSendModal(false);
                    setSelectedPatient('');
                    setSendForm({ type: 'sms', recipient: '', subject: '', content: '' });
                  }}
                  className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                  disabled={sending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 flex items-center space-x-2"
                >
                  {sending ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MessageMonitoring;
