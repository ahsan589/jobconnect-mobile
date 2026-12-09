# JobConnect - Job Portal Mobile App

A comprehensive job portal mobile application built with React Native and Expo, designed to connect job seekers with employers through an intuitive and feature-rich platform.  

## 🚀 Features
- **real-time messaging between employers and job seekers**
### For Job Seekers
- **User Registration & Authentication**: Secure signup and login with email verification  
- **Profile Management**: Complete profile setup with skills, experience, and resume upload  
- **Job Search & Filtering**: Advanced search with filters by location, salary, job type, and industry  
- **Job Applications**: Easy application process with resume submission  
- **Application Tracking**: Monitor application status and history  
- **Community Posts**: Share updates and advice, and like or comment on community posts  
- **Career Resources**: Practical guidance for resumes, job searches, interviews, and safe applications  

### For Employers
- **Company Profile**: Complete company information and branding  
- **Job Posting**: Create and manage job listings with detailed requirements  
- **Candidate Management**: View and manage job applications  
- **Analytics Dashboard**: Track job performance and application metrics  
- **Application Review**: Detailed candidate profiles and application management  
- **Direct Messaging**: Communicate with job seekers directly (🔄 *in progress*)  

## 🛠️ Technology Stack

- **Frontend**: React Native with Expo  
- **Navigation**: Expo Router for file-based routing  
- **Authentication**: Firebase Authentication  
- **Database**: Firebase Firestore  
- **Storage**: Firebase Storage for file uploads  
- **State Management**: React Context API  
- **UI Components**: React Native built-in components with custom styling  
- **Icons**: Expo Vector Icons (Material Icons, Ionicons)  

## 📱 Screenshots

### Login & Authentication
<p>
  <img src="screenshots/01_login.png" alt="Login screen" width="150">
  <img src="screenshots/02_signup.png" alt="Sign up" width="150">
</p>

### Job Seeker Features

#### Dashboard
<p>
  <img src="screenshots/03_home.png" alt="Job seeker dashboard" width="150">
</p>

#### Job Search & Applications
<p>
  <img src="screenshots/04_search.png" alt="Job search" width="150">
  <img src="screenshots/05_filters.png" alt="Job filters" width="150">
  <img src="screenshots/06_jobdetail.png" alt="Job details" width="150">
  <img src="screenshots/07_applied.png" alt="Applications" width="150">
</p>

#### Profile Management
<p>
  <img src="screenshots/08_profile.png" alt="Job seeker profile" width="150">
</p>

### Employer Features

#### Job Management
<p>
  <img src="screenshots/09_employer.png" alt="Employer dashboard" width="150">
  <img src="screenshots/10_myjobs.png" alt="My jobs" width="150">
  <img src="screenshots/11_post.png" alt="Post a job" width="150">
</p>

#### Candidate Management
<p>
  <img src="screenshots/12_candidates.png" alt="Candidates" width="150">
  <img src="screenshots/13_candidate.png" alt="Candidate details" width="150">
  <img src="screenshots/14_company.png" alt="Company profile" width="150">
</p>

## 🔧 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)  
- npm or yarn  
- Expo CLI  
- Firebase project with Authentication, Firestore, and Storage enabled  

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/jobconnect-mobile.git
   cd jobconnect-mobile
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)  
   - Enable Authentication, Firestore, and Storage  
   - Copy `.env.example` to `.env` and fill in your Firebase configuration values  

4. **Start the development server**
   ```bash
   npx expo start
   ```

5. **Run on device/emulator**
   - For iOS: Press `i` in the terminal  
   - For Android: Press `a` in the terminal  
   - For web: Press `w` in the terminal  

## 📁 Project Structure

```
jobconnect-mobile/
├── app/                          # Main application screens
│   ├── (auth)/                   # Authentication screens
│   │   ├── login.js
│   │   ├── register.js
│   │   └── verify-email.js
│   ├── (main)/                   # Main app screens
│   │   ├── employer/             # Employer-specific screens
│   │   ├── jobseeker/            # Job seeker screens
│   │   ├── analytics.js
│   │   ├── hybrid-layout.js      # Main navigation layout
│   │   └── settings.js
│   └── _layout.tsx               # Root layout
├── src/
│   ├── components/               # Reusable UI components
│   ├── contexts/                 # React contexts
│   ├── services/                 # API and service functions
│   ├── utils/                    # Utility functions
│   └── config/                   # Configuration files
├── assets/                       # Images and static assets
└── package.json
```

## 🔐 Firebase Configuration

Create a `.env` file in the root directory from `.env.example` and fill in your Firebase configuration and OpenRouter API key:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
EXPO_PUBLIC_FIREBASE_APP_ID=your-firebase-app-id
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=your-measurement-id
EXPO_PUBLIC_OPENROUTER_API_KEY=your-openrouter-api-key
```

## 🧭 Future Work

We plan to extend JobConnect with:  
- 🤖 **AI Career Consultant**: Smart recommendations for job seekers based on skills and experience  
- 📊 **Resume Analyzer**: AI-powered feedback on uploaded resumes  
- 🔔 **Push Notifications**: Real-time alerts for job postings, messages, and updates  
- 🌐 **Multilingual Support**: Accessibility for users across different regions  


**Made with ❤️ using React Native & Expo**  
