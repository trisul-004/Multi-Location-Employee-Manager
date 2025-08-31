# 📱 Multi-Location Employee Manager

A **React Native (Expo)** mobile application for managing employees and cashflow across multiple business locations.  
The app allows businesses to securely log in, add and manage employees with their details, and maintain **separate lists per location**.  

---

## ✨ Features

- 🔐 **User Authentication**  
  Secure login and signup using **Firebase Authentication** with session persistence.  

- 🏢 **Multi-Location Management**  
  Employees are grouped by location, ensuring clear data separation.  

- 👨‍💼 **Employee Management**  
  - Add employees with **Name, Job Title, and Salary**  
  - Delete employees when required  
  - View employee details in clean scrollable lists  

- 💾 **Persistent Storage**  
  Employee data is stored locally using **AsyncStorage** for offline access.  

- 🎨 **Beautiful UI/UX**  
  - Floating **“+” action button** for adding employees  
  - Centered modal popups with cancel (❌) and add options  
  - Gradient styling and responsive layouts  

---

## 🛠️ Tech Stack

- **React Native (Expo)**
- **Firebase Authentication**
- **AsyncStorage**
- **Expo Router**
- **React Context API**

---

## 🚀 Getting Started

Follow these steps to run the project locally.

### 1. Clone the repository
```bash
git clone https://github.com/your-username/employee-manager.git
cd employee-manager
```

### 2. Install dependencies
```bash
npm install
```

### 3. Add Firebase Config  
Create a Firebase project and add your configuration inside a `firebaseConfig.js` file.

```js
// firebaseConfig.js
import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

export const app = initializeApp(firebaseConfig);
```

### 4. Run the app
```bash
npx expo start
```

Scan the QR code in your Expo Go app to launch 🚀  

---

## 📸 Screenshots
(Add screenshots of Login, Employee List, and Add Employee Modal here)

---

## 📌 Future Improvements
- Cloud Firestore integration for real-time sync across devices  
- Role-based access control (Admin vs Employee)  
- Export employee data (CSV/PDF)  

---

## 👤 Author
**Your Name**  
- GitHub: [@your-username](https://github.com/your-username)  
- LinkedIn: [Your LinkedIn Profile]  
