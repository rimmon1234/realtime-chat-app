import React, { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import HomePage from "./pages/HomePage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import SignUpPage from "./pages/SignUpPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore.js";
import { useThemeStore } from "./store/useThemeStore.js";
import { useChatStore } from "./store/useChatStore.js";
import {Loader} from "lucide-react";
import {Toaster} from "react-hot-toast"

const App = () => {
  const {authUser,checkAuth,isCheckingAuth,socket}  = useAuthStore();
  const {theme}=useThemeStore()
  const subscribeToMessages = useChatStore(state => state.subscribeToMessages);
  const unsubscribeFromMessages = useChatStore(state => state.unsubscribeFromMessages);
  
  useEffect(()=>{
    checkAuth()
  },[checkAuth]);

  useEffect(()=>{
    if(socket){
      subscribeToMessages();
      return ()=> unsubscribeFromMessages();
    }
  },[socket,subscribeToMessages,unsubscribeFromMessages]);

  console.log({authUser});
  if(isCheckingAuth && !authUser) return(
    <div className="flex items-center justify-center h-screen">
      <Loader className="size-10 animate-spin" />
    </div>
  )
    

  return (
    <div data-theme={theme}>
      <Navbar />
      <Routes>
        <Route path="/" element={authUser ?<HomePage />:<Navigate to="/login"/>} />
        <Route path="/login" element={!authUser?<LoginPage />:<Navigate to="/"/>} />
        <Route path="/signup" element={!authUser?<SignUpPage />:<Navigate to="/"/>} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={authUser ?<ProfilePage />:<Navigate to="/login"/>} />
      </Routes>
      <Toaster/>
    </div>
  );
};

export default App;