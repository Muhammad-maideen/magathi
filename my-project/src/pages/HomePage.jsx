import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import EnhancedSliderWithNav from "../components/Header";
import AboutUs from "../components/AboutUs";
import Testimonial from "../components/Testimonial";
// import InvestorEducation from "../components/InvestorEducation";
import ScatterChart from "../components/ScatterChart";
import TermsAndConditions from "../components/TermsAndConditions";
import Counter from "../components/Counter";
import IndustriesSection from "../components/IndustriesSection";
import Footer from "../components/Footer";
import Contact from "../components/Contact";
import Testimonial1 from "../components/Testimonial1";
import { FaHeart } from "react-icons/fa";



export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const [showWelcomeSnackbar, setShowWelcomeSnackbar] = useState(false);

  useEffect(() => {
    // Check if user just logged in and show welcome message
    if (isAuthenticated && user) {
      // Check if this is a fresh login by looking for a flag in sessionStorage
      const hasShownWelcome = sessionStorage.getItem('welcomeShown');
      
      if (!hasShownWelcome) {
        setShowWelcomeSnackbar(true);
        sessionStorage.setItem('welcomeShown', 'true');
        
        // Auto-hide after 3 seconds
        const timer = setTimeout(() => {
          setShowWelcomeSnackbar(false);
        }, 3000);
        
        return () => clearTimeout(timer);
      }
    }
  }, [isAuthenticated, user]);

  const handleCloseSnackbar = () => {
    setShowWelcomeSnackbar(false);
  };

  return (
    <>
      {/* Welcome Snackbar */}
      {showWelcomeSnackbar && (
        <div className="fixed top-10 right-4 z-50 animate-slide-in-right">
          <div className="bg-[#53755d] text-white px-6 py-4 rounded-lg shadow-lg flex items-center gap-3 max-w-sm">
            <div className="flex-1">
              <p className="font-medium flex items-center gap-2">
                Welcome to Magathi{user?.firstName ? `, ${user.firstName}` : ''}! <FaHeart className="text-lg" />
              </p>
            </div>
            <button
              onClick={handleCloseSnackbar}
              className="text-white hover:text-gray-200 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <EnhancedSliderWithNav />
      <AboutUs />
      <Counter />
      {/* <InvestorEducation /> */}
      <IndustriesSection />
      {/* <ScatterChart /> */}
      <TermsAndConditions />
      <Testimonial1 />
      <Contact />
      <Footer />
    </>
  );
}
