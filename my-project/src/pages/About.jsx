import React, { useState, useEffect, useRef } from 'react';
  import { TrendingUp, Shield, Users, Award, ArrowRight, DollarSign, BarChart3, CheckCircle } from 'lucide-react';
  import { BsArrowBarRight } from "react-icons/bs";
  import { FaUsers, FaTrophy, FaCalculator } from 'react-icons/fa';
  import skill1 from '../assets/skills-1.png';
  import skill2 from '../assets/skills-2.png';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import HeaderNav from '../components/HeaderNav';
import Footer from '../components/Footer';

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

  // --- ClientLogoSlider Component ---
  const clientLogos = [
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMjAwIDUwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNmZmZmZmYiLz48dGV4dCB4PSIxMDAiIHk9IjMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NjY2NjIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkNsaWVudCBMb2dvPC90ZXh0Pjwvc3ZnPg==",
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMjAwIDUwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNmZmZmZmYiLz48dGV4dCB4PSIxMDAiIHk9IjMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NjY2NjIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkNsaWVudCBMb2dvPC90ZXh0Pjwvc3ZnPg==",
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMjAwIDUwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNmZmZmZmYiLz48dGV4dCB4PSIxMDAiIHk9IjMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NjY2NjIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkNsaWVudCBMb2dvPC90ZXh0Pjwvc3ZnPg==",
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMjAwIDUwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNmZmZmZmYiLz48dGV4dCB4PSIxMDAiIHk9IjMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NjY2NjIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkNsaWVudCBMb2dvPC90ZXh0Pjwvc3ZnPg==",
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMjAwIDUwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNmZmZmZmYiLz48dGV4dCB4PSIxMDAiIHk9IjMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NjY2NjIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkNsaWVudCBMb2dvPC90ZXh0Pjwvc3ZnPg==",
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMjAwIDUwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNmZmZmZmYiLz48dGV4dCB4PSIxMDAiIHk9IjMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NjY2NjIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkNsaWVudCBMb2dvPC90ZXh0Pjwvc3ZnPg==",
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB2aWV3Qm94PSIwIDAgMjAwIDUwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNmZmZmZmYiLz48dGV4dCB4PSIxMDAiIHk9IjMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NjY2NjIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkNsaWVudCBMb2dvPC90ZXh0Pjwvc3ZnPg=="
  ];

  const ClientLogoSlider = () => {
    const sliderRef = useRef(null);

    useEffect(() => {
      const ctx = gsap.context(() => {
        gsap.to(sliderRef.current, {
          xPercent: -100,
          repeat: -1,
          duration: 20,
          ease: "linear"
        });
      }, sliderRef);
      return () => ctx.revert();
    }, []);

    return (
      <div className="overflow-hidden w-full">
        <div
          ref={sliderRef}
          className="flex gap-8 items-center w-max"
          style={{ minWidth: "100%" }}
        >
          {clientLogos.concat(clientLogos).map((logo, idx) => (
            <div key={idx} className="flex-shrink-0 w-[170px] h-[70px] bg-white flex items-center justify-center shadow-md">
              <img src={logo} alt="Client Logo" className="w-16 h-16 object-contain" />
            </div>
          ))}
        </div>
      </div>
    );
  };

  const BenefitCard = ({ icon, title, desc }) => {
    const cardRef = useRef(null);

    useEffect(() => {
      gsap.from(cardRef.current, {
        opacity: 0,
        y: 40,
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top 90%",
          toggleActions: "play none none reverse"
        },
        duration: 0.7,
        ease: "power2.out"
      });
    }, []);

    return (
      <div ref={cardRef} className="bg-[#53755d] rounded-xl p-8 text-center shadow-lg text-white">
        <div className="text-4xl mb-4">{icon}</div>
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-white/80 text-sm">{desc}</p>
      </div>
    );
  };

  const ProcessStep = ({ step, title, desc }) => {
    const stepRef = useRef(null);

    useEffect(() => {
      gsap.from(stepRef.current, {
        opacity: 0,
        y: 40,
        scrollTrigger: {
          trigger: stepRef.current,
          start: "top 90%",
          toggleActions: "play none none reverse"
        },
        duration: 0.7,
        ease: "power2.out"
      });
    }, []);

    return (
      <div ref={stepRef} className="bg-white rounded-xl p-8 text-center shadow-lg text-[#53755d]">
        <div className="text-3xl font-bold mb-2">{step}</div>
        <h3 className="text-lg font-bold mb-2">{title}</h3>
        <p className="text-[#53755d] text-sm">{desc}</p>
      </div>
    );
  };

  const MutualFundsSection = () => {
    // Mutual Funds state/refs
    const [isVisible, setIsVisible] = useState(false);
    const [counts, setCounts] = useState({});
    const [hasStartedCounting, setHasStartedCounting] = useState(false);
    const sectionRef = useRef(null);

    // Financial Planning state/refs
    const [activeTab, setActiveTab] = useState('overview');
    const fpSectionRef = useRef(null);
    const leftContentRef = useRef(null);
    const rightSidebarRef = useRef(null);
    const yellowBoxRef = useRef(null);
    const grayBoxRef = useRef(null);

    useEffect(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        },
        { threshold: 0.1 }
      );
      if (sectionRef.current) observer.observe(sectionRef.current);
      return () => observer.disconnect();
    }, []);

    useEffect(() => {
      if (isVisible && !hasStartedCounting) {
        setHasStartedCounting(true);
        setTimeout(() => {
          startCounting();
        }, 500);
      }
    }, [isVisible, hasStartedCounting]);

    useEffect(() => {
      const ctx = gsap.context(() => {
        gsap.set([leftContentRef.current, rightSidebarRef.current, yellowBoxRef.current, grayBoxRef.current], {
          opacity: 0,
          y: 50
        });
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: fpSectionRef.current,
            start: "top 80%",
            end: "bottom 20%",
            toggleActions: "play none none reverse"
          }
        });
        tl.to(leftContentRef.current, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" })
          .to(rightSidebarRef.current, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, 0.2)
          .to(yellowBoxRef.current, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, 0.4)
          .to(grayBoxRef.current, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, 0.5);
      }, fpSectionRef);
      return () => ctx.revert();
    }, []);

    const features = [
      { icon: <Shield className="w-8 h-8" />, title: "SEBI Regulated", description: "All our mutual funds are regulated by Securities and Exchange Board of India" },
      { icon: <TrendingUp className="w-8 h-8" />, title: "High Returns", description: "Professionally managed portfolios with consistent growth potential" },
      { icon: <Users className="w-8 h-8" />, title: "Expert Management", description: "Managed by certified financial experts with years of experience" },
      { icon: <Award className="w-8 h-8" />, title: "Award Winning", description: "Recognized by leading financial institutions for excellence" }
    ];

    const stats = [
      { number: "₹50,000Cr+", label: "Assets Under Management" },
      { number: "5L+", label: "Happy Investors" },
      { number: "15+", label: "Years of Excellence" },
      { number: "25+", label: "Fund Options" }
    ];

  const whyChooseUsFeatures = [
    { icon: <Shield className="w-8 h-8" />, title: "Dedicated Specialists", description: "Duis eget diam quis elit dictum alidvolutpat terdunt thanissim non intwesollis eu mauris.", buttonText: "Meet the team" },
    { icon: <TrendingUp className="w-8 h-8" />, title: "Success Stories Rating", description: "Integer facilisis fringilla dolor ut luctus lvinar felis miat velitliquam at lorem fermentum orci.", buttonText: "View Client Review" },
    { icon: <Award className="w-8 h-8" />, title: "No front Appraisal Fees!", description: "Integer falsis fringilla dolor ut luctus nisl enenar felis viverra dignissim fermentum orci.", buttonText: "Why choose us" }
  ];

    const tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'mission', label: 'Mission & Vision' },
      { id: 'board', label: 'Board of Directors' },
      { id: 'management', label: 'Management Team' },
      { id: 'testimonials', label: 'Testimonials' },
      { id: 'faq', label: 'Frequently Ask Questions' }
    ];

    const content = {
      overview: {
        intro: "Our financial planning expertise covers eiusmod tempor dunt ut labore et dolore magna eiusmod tempor incididunt ut labore et dolore magna aliqua. Adipiscing elit sed do eiusmod tempor incididunt lorem eter dolore magna aliqua quis nostrud exercitiat ulam uconse.",
        capabilities: { title: "CAPABILITIES", text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do eiusmod tempor incididunt bore eter dolore magna aliqua quis nostrud exercitation ullamco uconsequat. Lorem ipsum dolor sit amet, consectetur adipiscing elit sed tempor." },
        specialised: { title: "SPECIALISED", text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." },
        strategic: { title: "Our Strategic Planning", text: "Lorem ipsum dolor sit amet, consectetur iscing elit sed do eiusmod tempor incididunt bore eter dolore magna aliqua quis nostrud exercita." },
        vision: { title: "Our Vision", text: "Consectetur adipiscing elit sed do eiusmod tempor incididunt quis nostrud exercitation ullanco labore nisl uton alique eron eiusmod tempor commodo consequat." },
        mission: { title: "Our Mission", text: "To strive towards adding value to the consectet tempor incididunt quis nostrud aliquip eron eiusmod tempor commodo conquat exercitation ullanco laboris nisl uton." },
        strategy: { title: "Our Strategy", text: "To identify potential areas of improvement within the ipsum dolor sit amet consectetur adipiscing elit. These eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exetipation" },
        values: { title: "Our Values", items: ["Innovation", "Excellence", "Respect", "Integrity"] }
      },
      mission: {
        intro: "Our mission and vision guide everything we do, from strategic planning to daily operations.",
        capabilities: { title: "VISION STATEMENT", text: "To be the leading financial planning firm that transforms businesses through innovative solutions and strategic expertise." },
        specialised: { title: "MISSION FOCUS", text: "We specialize in delivering comprehensive financial strategies that drive sustainable growth for our clients." },
        strategic: { title: "Strategic Vision", text: "Our strategic vision encompasses long-term growth, client satisfaction, and market leadership through continuous innovation." },
        vision: { title: "Core Vision", text: "To create lasting value for our clients by providing exceptional financial planning services and strategic guidance." },
        mission: { title: "Mission Statement", text: "Empowering businesses with strategic financial solutions that drive growth, efficiency, and long-term success." },
        strategy: { title: "Implementation Strategy", text: "We implement our mission through dedicated client service, continuous learning, and innovative approaches to financial challenges." },
        values: { title: "Mission Values", items: ["Client-Centric", "Innovation", "Excellence", "Integrity"] }
      },
      board: {
        intro: "Our board of directors brings decades of combined experience in financial planning and strategic business development.",
        capabilities: { title: "BOARD EXPERTISE", text: "Our directors have extensive backgrounds in finance, accounting, and business strategy, ensuring comprehensive oversight." },
        specialised: { title: "LEADERSHIP FOCUS", text: "Specialized leadership in corporate governance, risk management, and strategic planning initiatives." },
        strategic: { title: "Board Strategic Role", text: "The board provides strategic direction and oversight to ensure we meet our commitments to clients and stakeholders." },
        vision: { title: "Leadership Vision", text: "Our board envisions a future where financial planning drives sustainable business growth across all sectors." },
        mission: { title: "Board Mission", text: "To provide governance and strategic oversight that ensures exceptional service delivery and sustainable growth." },
        strategy: { title: "Governance Strategy", text: "Implementing robust governance frameworks that support innovation while maintaining the highest standards of accountability." },
        values: { title: "Board Values", items: ["Governance", "Accountability", "Strategic Thinking", "Ethical Leadership"] }
      },
      management: {
        intro: "Our management team combines strategic vision with operational excellence to deliver outstanding results for our clients.",
        capabilities: { title: "MANAGEMENT SKILLS", text: "Our team possesses diverse skills in financial analysis, project management, and client relationship building." },
        specialised: { title: "TEAM EXPERTISE", text: "Specialized expertise in financial modeling, risk assessment, and strategic business development." },
        strategic: { title: "Management Strategy", text: "Our management approach focuses on collaborative leadership and data-driven decision making." },
        vision: { title: "Team Vision", text: "To build and lead high-performing teams that consistently exceed client expectations and drive innovation." },
        mission: { title: "Management Mission", text: "Creating an environment of excellence where talent thrives and clients receive unparalleled service." },
        strategy: { title: "Team Strategy", text: "Developing and retaining top talent while fostering a culture of continuous improvement and client focus." },
        values: { title: "Team Values", items: ["Collaboration", "Excellence", "Innovation", "Client Focus"] }
      },
      testimonials: {
        intro: "Our clients' success stories speak to the quality and effectiveness of our financial planning services.",
        capabilities: { title: "CLIENT SUCCESS", text: "We have helped hundreds of clients achieve their financial goals through strategic planning and expert guidance." },
        specialised: { title: "PROVEN RESULTS", text: "Specialized in delivering measurable results that exceed client expectations and drive business growth." },
        strategic: { title: "Success Stories", text: "Our strategic approach has led to significant improvements in client financial performance and business outcomes." },
        vision: { title: "Client Vision", text: "We envision long-term partnerships where our clients achieve sustainable growth and financial stability." },
        mission: { title: "Service Mission", text: "To consistently deliver exceptional results that transform our clients' financial landscape and business prospects." },
        strategy: { title: "Client Strategy", text: "Building lasting relationships through transparent communication, reliable service, and consistent value delivery." },
        values: { title: "Service Values", items: ["Client Success", "Reliability", "Transparency", "Results-Driven"] }
      },
      faq: {
        intro: "Find answers to the most commonly asked questions about our financial planning services and processes.",
        capabilities: { title: "SERVICE INQUIRIES", text: "Common questions about our capabilities, service offerings, and how we can help your business grow." },
        specialised: { title: "EXPERT ANSWERS", text: "Specialized responses to technical questions about financial planning, strategy, and implementation." },
        strategic: { title: "Planning Questions", text: "Frequently asked questions about our strategic planning process and how we tailor solutions to each client." },
        vision: { title: "Process Questions", text: "Understanding our approach, methodology, and what clients can expect throughout their journey with us." },
        mission: { title: "Service Questions", text: "Common inquiries about our service delivery, timelines, and how we ensure client satisfaction." },
        strategy: { title: "Implementation Questions", text: "Questions about how we implement strategies, measure success, and provide ongoing support to our clients." },
        values: { title: "Common Questions", items: ["How do you start?", "What are the costs?", "Timeline expectations?", "Success metrics?"] }
      }
    };

    const extractNumericValue = (numberString) => {
      if (numberString.includes('Cr')) {
        return parseInt(numberString.replace(/[^\d]/g, '')) * 10000;
      } else if (numberString.includes('L')) {
        return parseInt(numberString.replace(/[^\d]/g, '')) * 100000;
      }
      return parseInt(numberString.replace(/[^\d]/g, ''));
    };

    const formatNumber = (value, originalString) => {
      if (originalString.includes('Cr+')) {
        return `₹${Math.floor(value / 10000)}Cr+`;
      } else if (originalString.includes('L+')) {
        return `${Math.floor(value / 100000)}L+`;
      } else if (originalString.includes('+')) {
        return `${value}+`;
      }
      return value.toString();
    };

    const startCounting = () => {
      stats.forEach((stat, index) => {
        const targetValue = extractNumericValue(stat.number);
        const duration = 2000;
        const steps = 60;
        const increment = targetValue / steps;
        let currentValue = 0;
        const timer = setInterval(() => {
          currentValue += increment;
          if (currentValue >= targetValue) {
            currentValue = targetValue;
            clearInterval(timer);
          }
          setCounts(prev => ({
            ...prev,
            [index]: Math.floor(currentValue)
          }));
        }, duration / steps);
      });
    };

    const handleTabChange = (tabId) => {
      gsap.to(leftContentRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.3,
        ease: "power2.inOut",
        onComplete: () => {
          setActiveTab(tabId);
          gsap.to(leftContentRef.current, {
            opacity: 1,
            y: 0,
            duration: 0.3,
            ease: "power2.out"
          });
        }
      });
    };

    const currentContent = content[activeTab];

    return (
      <section>
        <HeaderNav />
        {/* Page Title Section */}
        <section className="relative py-24 bg-cover bg-center overflow-hidden" style={{ backgroundImage: "url('/src/assets/banner-1.jpg')" }}>
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/40"></div>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30"></div>
            <div className="relative z-10 container mx-auto px-4">
            <div className="text-center text-white max-w-4xl mx-auto">
                <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-white to-green-200 bg-clip-text text-transparent">
                About Us
                </h1>
                <p className="text-lg md:text-xl text-gray-200 mb-8 leading-relaxed">
                 Professional wealth management with government-regulated transparency and compliance
                </p>
                <nav className="flex flex-wrap justify-center items-center space-x-2 md:space-x-3 text-sm md:text-base bg-white/10 backdrop-blur-sm rounded-full px-4 md:px-6 py-2 md:py-3 inline-flex">
                <a href="/" className="hover:text-green-300 transition-colors">Home</a>
                <span className="text-gray-400">/</span>
                <span className="text-green-300 font-medium">About Us</span>
                </nav>
            </div>
            </div>
        </section>
        {/* Financial Planning Section */}
        <div ref={fpSectionRef} className="bg-gray-50 py-16 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              <div ref={leftContentRef} className="lg:col-span-3 space-y-8">
                <p className="text-gray-600 text-sm md:text-base leading-relaxed">
                  {currentContent.intro}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-800 mb-3 tracking-wider">
                        {currentContent.capabilities.title}
                      </h3>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {currentContent.capabilities.text}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-800 mb-3 tracking-wider">
                        {currentContent.specialised.title}
                      </h3>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {currentContent.specialised.text}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-6">
                  <h2 className="text-xl md:text-2xl font-semibold text-gray-800">
                    {currentContent.strategic.title}
                  </h2>
                  <p className="text-gray-600 text-sm md:text-base leading-relaxed">
                    {currentContent.strategic.text}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">
                        {currentContent.vision.title}
                      </h3>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {currentContent.vision.text}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">
                        {currentContent.mission.title}
                      </h3>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {currentContent.mission.text}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">
                        {currentContent.strategy.title}
                      </h3>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {currentContent.strategy.text}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">
                        {currentContent.values.title}
                      </h3>
                      <ul className="space-y-1">
                        {currentContent.values.items.map((item, index) => (
                          <li key={index} className="text-gray-600 text-sm">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
              <div ref={rightSidebarRef} className="lg:col-span-1 space-y-6">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-800 text-sm tracking-wider">
                      ABOUT OUR FIRMS
                    </h3>
                  </div>
                  <div className="p-2">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => handleTabChange(tab.id)}
                        className={`w-full text-left px-4 py-3 text-sm rounded-md transition-all duration-300 ${
                          activeTab === tab.id
                            ? 'bg-[#53755d] text-white'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-[#53755d]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div ref={yellowBoxRef} className="bg-yellow-50 rounded-lg p-6 text-center">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">
                    Need Help To Grow Your Business?
                  </h3>
                  <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                    Investment Expert will help you start your own company.
                  </p>
                  <button className="bg-white text-[#53755d] px-6 py-2 rounded-full font-medium text-sm hover:bg-gray-50 transition-colors duration-300">
                    <a href="#" className="block">GET IN TOUCH</a>
                  </button>
                </div>
                <div ref={grayBoxRef} className="bg-[#53755d]/40 rounded-lg p-6 text-center text-white">
                  <h3 className="text-lg font-semibold mb-2">
                    Innovative Tools for Investor
                  </h3>
                  <p className="text-sm mb-4 leading-relaxed opacity-90">
                    We employ a long-established strategy, sector-focused investing across all of our markets globally.
                  </p>
                  <button className="border border-white text-white px-6 py-2 rounded-full font-medium text-sm hover:bg-white hover:text-[#53755d] transition-all duration-300">
                    <a href="#" className="block">LEARN MORE</a>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mutual Funds Main Content Grid */}
        <div ref={sectionRef} className="overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center mb-16">
              <div className={`transform transition-all duration-1000 delay-200 ${
                isVisible ? 'translate-x-0 opacity-100' : '-translate-x-10 opacity-0'
              }`}>
                <div className="relative">
                  <div className="p-20">
                    <div className="aspect-video flex items-center justify-center mb-6">
                      <div className="grid grid-cols-2">
                        <div className="flex items-start justify-center">  
                          <img src={skill1} alt="Skill 1" className="h-64 sm:h-80 md:h-96 w-full max-w-xs object-cover rounded-lg" />
                        </div>
                        <div className="flex items-start justify-center mt-8 sm:mt-12 md:mt-16 relative">
                          <img src={skill2} alt="Skill 2" className="h-56 sm:h-72 md:h-80 w-full max-w-xs object-cover rounded-tl-[30px] rounded-tr-[8px] rounded-br-none rounded-bl-none" />
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 bg-white overflow-hidden">
                      {stats.map((stat, index) => {
                        const isRightColumn = index % 2 === 1;
                        const isBottomRow = index >= 2;
                        let borderClasses = '';
                        if (!isRightColumn) borderClasses += 'border-r ';
                        if (!isBottomRow) borderClasses += 'border-b ';
                        const currentCount = counts[index] || 0;
                        const displayValue = formatNumber(currentCount, stat.number);
                        return (
                          <div 
                            key={index}
                            className={`text-center p-4 bg-white transform transition-all duration-500 delay-${300 + index * 100} cursor-pointer hover:scale-105 hover:shadow-lg hover:shadow-gray-200 hover:-translate-y-1 ${borderClasses}border-gray-300 ${
                              isVisible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
                            }`}
                          >
                            <div className="text-4xl font-normal text-[#53755d] mb-1">
                              {displayValue}
                            </div>
                            <div className="text-sm text-gray-600">{stat.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
              <div className={`transform transition-all duration-1000 delay-400 ${
                isVisible ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'
              }`}>
                <div className="p-8">
                  <div className="lg:col-span-4 order-2 lg:order-1">
                    <div className="space-y-6">
                      <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                        <span className="text-[#53755dff] text-sm font-medium">About Us</span>
                        <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mt-2 leading-tight">
                          Experts in Providing Investment Consulting Services
                        </h2>
                      </div>
                      <div className={`space-y-4 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                        <h3 className="text-xl md:text-2xl font-bold text-gray-900">Service Since 2004</h3>
                        <p className="text-gray-600 leading-relaxed text-sm md:text-base">
                          MFSPL is a team of Financial Professionals with enriching experience over 20 years. 
                          Our Endeavour is to uplift the financial health of our clients by providing professional 
                          Financial stability after doing a 360-degree analysis. We strive to help the clients 
                          achieve their goal by being transparent and providing a platform with ample products 
                          and impeccable services.
                        </p>
                        <div className="pt-4">
                          <a href="#" className="inline-block bg-[#53755d] text-white px-8 py-3 font-medium transition-all duration-300 hover:scale-105 hover:bg-[#3e5d49] shadow-none hover:shadow-lg [border-top-left-radius:20px] [border-top-right-radius:0px] [border-bottom-right-radius:20px] [border-bottom-left-radius:0px]">
                            Our History
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Trust Indicators */}
            <div className={`transform transition-all duration-1000 delay-600 ${
              isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
            }`}>
              <div className="bg-[#53755d]/90 backdrop-blur-sm [border-top-left-radius:100px] [border-top-right-radius:0px] [border-bottom-right-radius:20px] [border-bottom-left-radius:0px] p-8 border border-yellow-50/20">
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-yellow-50 mb-4">
                    Trusted by Government & Financial Institutions
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-6 bg-yellow-50/5 rounded-xl border border-yellow-50/10">
                    <CheckCircle className="w-12 h-12 text-yellow-200 mx-auto mb-4" />
                    <h4 className="text-yellow-50 font-semibold text-lg mb-2">RBI Guidelines</h4>
                    <p className="text-yellow-50/70">Compliant with Reserve Bank of India regulations</p>
                    <p className="flex items-center justify-center gap-2 text-yellow-200 mt-3 cursor-pointer hover:text-yellow-100 hover:translate-x-1 transition-all duration-300 font-medium">
                      Know More <BsArrowBarRight className="transition-transform duration-300 hover:translate-x-1" />
                    </p>
                  </div>
                  <div className="text-center p-6 bg-yellow-50/5 rounded-xl border border-yellow-50/10">
                    <CheckCircle className="w-12 h-12 text-yellow-200 mx-auto mb-4" />
                    <h4 className="text-yellow-50 font-semibold text-lg mb-2">SEBI Registered</h4>
                    <p className="text-yellow-50/70">Securities and Exchange Board certified</p>
                    <p className="flex items-center justify-center gap-2 text-yellow-200 mt-3 cursor-pointer hover:text-yellow-100 hover:translate-x-1 transition-all duration-300 font-medium">
                      Know More <BsArrowBarRight className="transition-transform duration-300 hover:translate-x-1" />
                    </p>
                  </div>
                  <div className="text-center p-6 bg-yellow-50/5 rounded-xl border border-yellow-50/10">
                    <CheckCircle className="w-12 h-12 text-yellow-200 mx-auto mb-4" />
                    <h4 className="text-yellow-50 font-semibold text-lg mb-2">AMFI Member</h4>
                    <p className="text-yellow-50/70">Association of Mutual Funds in India member</p>
                    <p className="flex items-center justify-center gap-2 text-yellow-200 mt-3 cursor-pointer hover:text-yellow-100 hover:translate-x-1 transition-all duration-300 font-medium">
                      Know More <BsArrowBarRight className="transition-transform duration-300 hover:translate-x-1" />
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Why People Choose Us Section - New Design */}
        <div className="py-20 px-4 bg-gradient-to-br from-gray-50 via-white to-gray-100 relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-10 left-10 w-32 h-32 bg-[#53755d] rounded-full"></div>
            <div className="absolute top-40 right-20 w-24 h-24 bg-yellow-400 rounded-full"></div>
            <div className="absolute bottom-20 left-1/4 w-16 h-16 bg-[#53755d] rounded-full"></div>
            <div className="absolute bottom-40 right-1/3 w-20 h-20 bg-yellow-400 rounded-full"></div>
          </div>
          
          <div className="max-w-7xl mx-auto relative z-10">
            {/* Header Section */}
            <div className="text-center mb-20">
              <div className="inline-flex items-center px-4 py-2 bg-[#53755d]/10 rounded-full mb-6">
                <span className="text-[#53755d] text-sm font-semibold tracking-wider">WHY CHOOSE US</span>
              </div>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                Trusted by <span className="text-[#53755d]">Thousands</span> of Investors
              </h2>
              <p className="text-gray-600 max-w-3xl mx-auto text-lg leading-relaxed">
                We combine decades of expertise with cutting-edge technology to deliver 
                exceptional financial solutions that help you achieve your investment goals.
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
              {whyChooseUsFeatures.map((feature, index) => {
                const cardRef = useRef(null);
                const iconRef = useRef(null);
                const contentRef = useRef(null);

                useEffect(() => {
                  const ctx = gsap.context(() => {
                    gsap.from(cardRef.current, {
                      opacity: 0,
                      y: 60,
                      scrollTrigger: {
                        trigger: cardRef.current,
                        start: "top 85%",
                        toggleActions: "play none none reverse"
                      },
                      duration: 0.8,
                      ease: "power2.out",
                      delay: index * 0.2
                    });

                    gsap.from(iconRef.current, {
                      scale: 0,
                      rotation: -180,
                      scrollTrigger: {
                        trigger: cardRef.current,
                        start: "top 85%",
                        toggleActions: "play none none reverse"
                      },
                      duration: 0.6,
                      ease: "back.out(1.7)",
                      delay: index * 0.2 + 0.3
                    });

                    gsap.from(contentRef.current, {
                      opacity: 0,
                      y: 30,
                      scrollTrigger: {
                        trigger: cardRef.current,
                        start: "top 85%",
                        toggleActions: "play none none reverse"
                      },
                      duration: 0.6,
                      ease: "power2.out",
                      delay: index * 0.2 + 0.5
                    });
                  }, cardRef);
                  return () => ctx.revert();
                }, [index]);

                return (
                  <div
                    key={index}
                    ref={cardRef}
                    className="group relative bg-white p-8 shadow-lg hover:shadow-2xl transition-all duration-500 cursor-pointer
                             border border-gray-100 hover:border-[#53755d]/20 hover:-translate-y-2"
                    style={{
                      borderTopLeftRadius: '0px',
                      borderTopRightRadius: '50px',
                      borderBottomLeftRadius: '50px',
                      borderBottomRightRadius: '0px'
                    }}
                  >
                    {/* Icon Container */}
                    <div className="relative mb-8">
                      <div 
                        ref={iconRef}
                        className="w-20 h-20 bg-gradient-to-br from-[#53755d] to-[#3e5d49] flex items-center justify-center
                                 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg"
                        style={{
                          borderTopLeftRadius: '0px',
                          borderTopRightRadius: '20px',
                          borderBottomLeftRadius: '20px',
                          borderBottomRightRadius: '0px'
                        }}
                      >
                        <div className="text-white text-3xl">
                          {feature.icon}
                        </div>
                      </div>
                      {/* Decorative Element */}
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>

                    {/* Content */}
                    <div ref={contentRef} className="space-y-4">
                      <h3 className="text-2xl font-bold text-gray-900 group-hover:text-[#53755d] transition-colors duration-300">
                        {feature.title}
                      </h3>
                      <p className="text-gray-600 leading-relaxed text-base">
                        {feature.description}
                      </p>
                      <button className="inline-flex items-center text-[#53755d] font-semibold group-hover:text-[#3e5d49] transition-colors duration-300 cursor-pointer">
                        {feature.buttonText}
                        <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                      </button>
                    </div>

                    {/* Hover Effect Overlay */}
                    <div 
                      className="absolute inset-0 bg-gradient-to-br from-[#53755d]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                      style={{
                        borderTopLeftRadius: '0px',
                        borderTopRightRadius: '50px',
                        borderBottomLeftRadius: '50px',
                        borderBottomRightRadius: '0px'
                      }}
                    ></div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Stats Section */}
            <div className="bg-gradient-to-r from-[#53755d] to-[#3e5d49] rounded-3xl p-12 text-center text-white relative overflow-hidden">
              {/* Background Pattern */}
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 left-0 w-full h-full" style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                }}></div>
              </div>
              
              <div className="relative z-10">
                <h3 className="text-3xl md:text-4xl font-bold mb-4">
                  Join Our Growing Community
                </h3>
                <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">
                  Experience the difference of working with a team that puts your financial success first
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
                  <div className="text-center">
                    <div className="text-4xl md:text-5xl font-bold text-yellow-300 mb-2">20+</div>
                    <div className="text-white/90">Years Experience</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl md:text-5xl font-bold text-yellow-300 mb-2">10K+</div>
                    <div className="text-white/90">Happy Clients</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl md:text-5xl font-bold text-yellow-300 mb-2">₹500Cr+</div>
                    <div className="text-white/90">Assets Managed</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* About Section with Client Logos Slider */}
        <section className="bg-[#53755d] py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">About Our Company</h2>
              <p className="text-white/80 max-w-xl mx-auto text-sm md:text-base">
                We are committed to providing transparent, reliable, and innovative mutual fund solutions for every investor.
              </p>
            </div>
            <ClientLogoSlider />
          </div>
        </section>
        <Footer />
      </section>
    );
  };

  export default MutualFundsSection;