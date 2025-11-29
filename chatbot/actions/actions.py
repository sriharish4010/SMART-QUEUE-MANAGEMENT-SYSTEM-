# Custom Actions for Smart Queue Token Management System Chatbot
# This file contains Python actions that integrate with your backend API

from typing import Any, Text, Dict, List
from rasa_sdk import Action, Tracker
from rasa_sdk.executor import CollectingDispatcher
from rasa_sdk.events import SlotSet
import requests
import os
from datetime import datetime
import openai

# Backend API configuration
API_BASE_URL = os.getenv('API_BASE_URL', 'http://localhost:5000/api')
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY', '')

# Initialize OpenAI
openai.api_key = OPENAI_API_KEY


class ActionCheckTokenStatus(Action):
    """Check the status of a patient's token"""
    
    def name(self) -> Text:
        return "action_check_token_status"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        token_number = tracker.get_slot('token_number')
        
        if not token_number:
            dispatcher.utter_message(text="Please provide your token number.")
            return []
        
        try:
            # Call backend API
            response = requests.get(f"{API_BASE_URL}/appointments/token/{token_number}")
            
            if response.status_code == 200:
                data = response.json()
                appointment = data.get('appointment', {})
                
                status = appointment.get('status', 'unknown')
                patient_name = appointment.get('patient', {}).get('name', 'Patient')
                doctor_name = appointment.get('doctor', {}).get('name', 'Unknown')
                time_slot = appointment.get('timeSlot', 'N/A')
                
                message = f"🎫 **Token #{token_number}**\\n\\n"
                message += f"👤 Patient: {patient_name}\\n"
                message += f"👨‍⚕️ Doctor: Dr. {doctor_name}\\n"
                message += f"⏰ Time Slot: {time_slot}\\n"
                message += f"📊 Status: {status.upper()}\\n\\n"
                
                if status == 'scheduled':
                    message += "✅ Your appointment is confirmed!"
                elif status == 'in-progress':
                    message += "🏥 Your consultation is currently in progress"
                elif status == 'completed':
                    message += "✔️ Your appointment has been completed"
                elif status == 'cancelled':
                    message += "❌ This appointment was cancelled"
                
                dispatcher.utter_message(text=message)
            else:
                dispatcher.utter_message(text=f"❌ Token #{token_number} not found. Please check your token number.")
        
        except Exception as e:
            dispatcher.utter_message(text="⚠️ Sorry, I'm having trouble connecting to the system. Please try again later.")
        
        return []


class ActionGetQueuePosition(Action):
    """Get the current position in queue"""
    
    def name(self) -> Text:
        return "action_get_queue_position"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        token_number = tracker.get_slot('token_number')
        
        try:
            url = f"{API_BASE_URL}/appointments/queue"
            if token_number:
                url += f"?token={token_number}"
            
            response = requests.get(url)
            
            if response.status_code == 200:
                data = response.json()
                position = data.get('position', 0)
                total = data.get('total', 0)
                ahead = position - 1 if position > 0 else 0
                
                message = f"📊 **Queue Information**\\n\\n"
                message += f"🎯 Your Position: **{position}** of {total}\\n"
                message += f"👥 People ahead: **{ahead}**\\n\\n"
                
                if position == 1:
                    message += "🎉 You're next! Please be ready."
                elif position <= 3:
                    message += "⚡ You'll be called soon!"
                else:
                    message += "⏳ Please wait for your turn."
                
                dispatcher.utter_message(text=message)
            else:
                dispatcher.utter_message(text="Unable to fetch queue information.")
        
        except Exception as e:
            dispatcher.utter_message(text="⚠️ Error fetching queue position. Please try again.")
        
        return []


class ActionCalculateWaitingTime(Action):
    """Calculate estimated waiting time"""
    
    def name(self) -> Text:
        return "action_calculate_waiting_time"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        token_number = tracker.get_slot('token_number')
        
        try:
            response = requests.get(f"{API_BASE_URL}/appointments/waiting-time/{token_number}")
            
            if response.status_code == 200:
                data = response.json()
                wait_time = data.get('estimatedWaitTime', 0)
                position = data.get('position', 0)
                
                hours = wait_time // 60
                minutes = wait_time % 60
                
                message = f"⏱️ **Estimated Waiting Time**\\n\\n"
                if hours > 0:
                    message += f"⏰ Approximately **{hours}h {minutes}m**\\n"
                else:
                    message += f"⏰ Approximately **{minutes} minutes**\\n"
                
                message += f"📍 Position: {position}\\n\\n"
                
                if wait_time < 15:
                    message += "🚀 Very soon! Please stay nearby."
                elif wait_time < 30:
                    message += "⏳ Should be called shortly."
                else:
                    message += "💡 You have time to relax in the waiting area."
                
                dispatcher.utter_message(text=message)
            else:
                dispatcher.utter_message(text="Unable to calculate waiting time.")
        
        except Exception as e:
            dispatcher.utter_message(text="⚠️ Error calculating wait time.")
        
        return []


class ActionFindDoctor(Action):
    """Find doctors by specialization"""
    
    def name(self) -> Text:
        return "action_find_doctor"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        specialization = tracker.get_slot('specialization')
        
        try:
            url = f"{API_BASE_URL}/doctor"
            if specialization:
                url += f"?specialization={specialization}"
            
            response = requests.get(url)
            
            if response.status_code == 200:
                doctors = response.json()
                
                if not doctors:
                    dispatcher.utter_message(text="No doctors found for this specialization.")
                    return []
                
                message = f"👨‍⚕️ **Available Doctors**\\n\\n"
                
                for idx, doctor in enumerate(doctors[:5], 1):
                    name = doctor.get('name', 'Unknown')
                    spec = doctor.get('specialization', 'N/A')
                    exp = doctor.get('experience', 0)
                    status = doctor.get('status', 'available')
                    
                    status_emoji = "🟢" if status == "available" else "🔴"
                    
                    message += f"{idx}. **Dr. {name}**\\n"
                    message += f"   🏥 {spec}\\n"
                    message += f"   📚 {exp} years experience\\n"
                    message += f"   {status_emoji} {status.capitalize()}\\n\\n"
                
                dispatcher.utter_message(text=message)
            else:
                dispatcher.utter_message(text="Unable to fetch doctor information.")
        
        except Exception as e:
            dispatcher.utter_message(text="⚠️ Error fetching doctors.")
        
        return []


class ActionGetDoctorAvailability(Action):
    """Check doctor's availability"""
    
    def name(self) -> Text:
        return "action_get_doctor_availability"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        doctor_name = tracker.get_slot('doctor_name')
        
        try:
            response = requests.get(f"{API_BASE_URL}/doctor")
            
            if response.status_code == 200:
                doctors = response.json()
                
                # Find doctor by name
                doctor = next((d for d in doctors if doctor_name.lower() in d.get('name', '').lower()), None)
                
                if doctor:
                    name = doctor.get('name', 'Unknown')
                    status = doctor.get('status', 'unknown')
                    available_days = doctor.get('availableDays', [])
                    
                    message = f"👨‍⚕️ **Dr. {name}**\\n\\n"
                    message += f"📊 Status: {status.upper()}\\n"
                    message += f"📅 Available Days: {', '.join(available_days) if available_days else 'Check with reception'}\\n\\n"
                    
                    if status == 'available':
                        message += "✅ Doctor is currently available for appointments!"
                    elif status == 'busy':
                        message += "⏳ Doctor is currently busy. You can book for later."
                    else:
                        message += "🔴 Doctor is currently on break."
                    
                    dispatcher.utter_message(text=message)
                else:
                    dispatcher.utter_message(text=f"Doctor {doctor_name} not found.")
            else:
                dispatcher.utter_message(text="Unable to check availability.")
        
        except Exception as e:
            dispatcher.utter_message(text="⚠️ Error checking availability.")
        
        return []


class ActionGetHospitalInfo(Action):
    """Get hospital information"""
    
    def name(self) -> Text:
        return "action_get_hospital_info"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        intent = tracker.latest_message['intent'].get('name')
        
        if intent == 'hospital_hours':
            message = "🏥 **Hospital Hours**\\n\\n"
            message += "📅 Monday - Friday: 8:00 AM - 8:00 PM\\n"
            message += "📅 Saturday: 8:00 AM - 6:00 PM\\n"
            message += "📅 Sunday: 9:00 AM - 2:00 PM\\n\\n"
            message += "🚨 Emergency: 24/7"
        
        elif intent == 'hospital_location':
            message = "📍 **Hospital Location**\\n\\n"
            message += "🏥 Smart Queue Hospital\\n"
            message += "📮 123 Healthcare Street\\n"
            message += "🌆 Karur, Tamil Nadu - 639001\\n\\n"
            message += "🗺️ Coordinates:\\n"
            message += "Latitude: 10.9603\\n"
            message += "Longitude: 78.0816\\n\\n"
            message += "🚗 Parking available on premises"
        
        elif intent == 'emergency_contact':
            message = "🚨 **Emergency Contact**\\n\\n"
            message += "📞 Helpline: 108 (Ambulance)\\n"
            message += "📞 Hospital: +91 123 456 7890\\n"
            message += "📞 Emergency Desk: +91 123 456 7891\\n"
            message += "📧 Email: emergency@smartqueue.hospital\\n\\n"
            message += "⚠️ For life-threatening emergencies, call 108 immediately!"
        
        else:
            message = "How can I help you with hospital information?"
        
        dispatcher.utter_message(text=message)
        return []


class ActionCheckPrescription(Action):
    """Check prescription for an appointment"""
    
    def name(self) -> Text:
        return "action_check_prescription"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        token_number = tracker.get_slot('token_number')
        
        if not token_number:
            dispatcher.utter_message(text="Please provide your token number to check prescription.")
            return []
        
        try:
            response = requests.get(f"{API_BASE_URL}/prescriptions/appointment/{token_number}")
            
            if response.status_code == 200:
                prescription = response.json()
                
                presc_number = prescription.get('prescriptionNumber', 'N/A')
                diagnosis = prescription.get('diagnosis', 'N/A')
                medications = prescription.get('medications', [])
                
                message = f"💊 **Prescription Details**\\n\\n"
                message += f"🔖 Prescription #: {presc_number}\\n"
                message += f"🩺 Diagnosis: {diagnosis}\\n\\n"
                message += f"💉 **Medications:**\\n"
                
                for idx, med in enumerate(medications, 1):
                    med_name = med.get('name', 'N/A')
                    dosage = med.get('dosage', 'N/A')
                    frequency = med.get('frequency', 'N/A')
                    duration = med.get('duration', 'N/A')
                    
                    message += f"{idx}. {med_name}\\n"
                    message += f"   📏 Dosage: {dosage}\\n"
                    message += f"   🕐 Frequency: {frequency}\\n"
                    message += f"   ⏱️ Duration: {duration}\\n\\n"
                
                dispatcher.utter_message(text=message)
            else:
                dispatcher.utter_message(text="No prescription found for this token.")
        
        except Exception as e:
            dispatcher.utter_message(text="⚠️ Error fetching prescription.")
        
        return []


class ActionBookAppointment(Action):
    """Book a new appointment"""
    
    def name(self) -> Text:
        return "action_book_appointment"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        message = "📅 **Book Appointment**\\n\\n"
        message += "To book an appointment, please use the web portal:\\n\\n"
        message += "1️⃣ Go to the Appointments section\\n"
        message += "2️⃣ Select your preferred doctor\\n"
        message += "3️⃣ Choose date and time slot\\n"
        message += "4️⃣ Provide your symptoms\\n"
        message += "5️⃣ Confirm booking\\n\\n"
        message += "You'll receive a token number via SMS and email! 📲"
        
        dispatcher.utter_message(text=message)
        return []


class ActionCancelAppointment(Action):
    """Cancel an existing appointment"""
    
    def name(self) -> Text:
        return "action_cancel_appointment"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        token_number = tracker.get_slot('token_number')
        
        if not token_number:
            message = "To cancel your appointment, please provide your token number."
        else:
            message = f"🚫 **Cancel Appointment**\\n\\n"
            message += f"To cancel token #{token_number}:\\n\\n"
            message += "Please log into your patient portal and navigate to 'My Appointments' to cancel.\\n\\n"
            message += "⚠️ Cancellations should be made at least 2 hours before the appointment time."
        
        dispatcher.utter_message(text=message)
        return []


class ActionGPTResponse(Action):
    """Handle complex queries using OpenAI GPT"""
    
    def name(self) -> Text:
        return "action_gpt_response"
    
    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        user_message = tracker.latest_message.get('text', '')
        
        if not OPENAI_API_KEY:
            dispatcher.utter_message(text="I'm not sure how to answer that. Please rephrase or ask about appointments, doctors, or hospital information.")
            return []
        
        try:
            # Build context from conversation
            context = "You are an AI assistant for Smart Queue Token Management System, a hospital queue management application. "
            context += "Help users with appointments, token status, doctor information, and hospital services. "
            context += "Be professional, concise, and helpful.\\n\\n"
            context += f"User question: {user_message}"
            
            response = openai.ChatCompletion.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a helpful hospital assistant for Smart Queue Management System."},
                    {"role": "user", "content": context}
                ],
                max_tokens=200,
                temperature=0.7
            )
            
            gpt_reply = response.choices[0].message['content'].strip()
            
            message = f"🤖 **AI Assistant:**\\n\\n{gpt_reply}\\n\\n"
            message += "💡 For specific tasks like booking or canceling appointments, please use the web portal."
            
            dispatcher.utter_message(text=message)
        
        except Exception as e:
            dispatcher.utter_message(text="I'm having trouble processing that request. Please try asking in a different way or contact support.")
        
        return []


# Register all actions
all_actions = [
    ActionCheckTokenStatus,
    ActionGetQueuePosition,
    ActionCalculateWaitingTime,
    ActionFindDoctor,
    ActionGetDoctorAvailability,
    ActionGetHospitalInfo,
    ActionCheckPrescription,
    ActionBookAppointment,
    ActionCancelAppointment,
    ActionGPTResponse
]
