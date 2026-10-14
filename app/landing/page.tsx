"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Menu, X, ChevronRight, Stethoscope, HeartPulse, 
  Activity, Calendar, Shield, Users, ArrowRight, 
  CheckCircle, Globe, MessageCircle, Share2, Link2, 
  Star, Clock, Phone, MapPin, Mail, Quote, ShieldCheck, PlayCircle
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-teal-100 selection:text-teal-900">
      {/* HEADER */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-white/90 backdrop-blur-md shadow-sm py-3' : 'bg-transparent py-5'}`}>
        <div className="container mx-auto px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-lg shadow-teal-600/20">
              <HeartPulse size={24} strokeWidth={2.5} />
            </div>
            <span className={`text-xl font-bold tracking-tight ${isScrolled ? 'text-slate-900' : 'text-slate-900'}`}>Garmonik<span className="text-teal-600">Klinika</span></span>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            <Link href="#services" className="text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors">Services</Link>
            <Link href="#about" className="text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors">About Us</Link>
            <Link href="#team" className="text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors">Doctors</Link>
            <Link href="#testimonials" className="text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors">Reviews</Link>
            <Link href="#contact" className="text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors">Contact</Link>
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <Link href="/auth/login">
              <Button variant="ghost" className="text-slate-600 hover:text-teal-600 font-medium">Log in</Button>
            </Link>
            <Button className="bg-teal-600 hover:bg-teal-700 text-white rounded-full px-6 shadow-md shadow-teal-600/20">
              Book Appointment
            </Button>
          </div>

          {/* Mobile Menu Toggle */}
          <button className="md:hidden text-slate-600" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-white pt-20 px-4 pb-6 flex flex-col h-screen md:hidden animate-in slide-in-from-top-4">
          <nav className="flex flex-col gap-6 text-lg p-4">
            <Link href="#services" onClick={() => setMobileMenuOpen(false)} className="font-medium text-slate-900 border-b border-slate-100 pb-4">Services</Link>
            <Link href="#about" onClick={() => setMobileMenuOpen(false)} className="font-medium text-slate-900 border-b border-slate-100 pb-4">About Us</Link>
            <Link href="#team" onClick={() => setMobileMenuOpen(false)} className="font-medium text-slate-900 border-b border-slate-100 pb-4">Doctors</Link>
            <Link href="#contact" onClick={() => setMobileMenuOpen(false)} className="font-medium text-slate-900 border-b border-slate-100 pb-4">Contact</Link>
            <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)} className="font-medium text-teal-600 pt-2">Login to Portal</Link>
          </nav>
        </div>
      )}

      {/* HERO SECTION */}
      <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden">
        {/* Background blobs */}
        <div className="absolute top-0 right-0 -z-10 translate-x-1/3 -translate-y-1/4">
          <div className="w-[600px] h-[600px] rounded-full bg-teal-100/50 blur-[80px] mix-blend-multiply" />
        </div>
        <div className="absolute bottom-0 left-0 -z-10 -translate-x-1/3 translate-y-1/4">
          <div className="w-[500px] h-[500px] rounded-full bg-blue-100/50 blur-[80px] mix-blend-multiply" />
        </div>

        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-100 text-teal-700 text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
              </span>
              Accepting New Patients
            </div>
            
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 mb-6 leading-[1.1]">
              Modern Healthcare, <br className="hidden md:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-blue-600">Personalized for You</span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Experience a new standard of medical care where advanced technology meets compassionate human connection. Your health journey starts here.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="h-14 px-8 text-base bg-teal-600 hover:bg-teal-700 text-white rounded-full shadow-xl shadow-teal-600/20 w-full sm:w-auto">
                Book an Appointment
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Link href="/auth/login" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="h-14 px-8 text-base rounded-full w-full sm:w-auto border-slate-200 text-slate-700 hover:bg-slate-50">
                  <Activity className="ml-2 h-5 w-5 mr-2" />
                  Patient Portal
                </Button>
              </Link>
            </div>

            <div className="mt-16 pt-8 border-t border-slate-200/60 flex flex-wrap justify-center gap-x-12 gap-y-6 text-slate-500">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-teal-600" />
                <span className="font-medium text-sm">Certified Specialists</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-teal-600" />
                <span className="font-medium text-sm">24/7 Emergency Support</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-teal-600" />
                <span className="font-medium text-sm">4.9/5 Patient Rating</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES SECTION */}
      <section id="services" className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-teal-600 font-semibold tracking-wide uppercase text-sm mb-3">Our Services</h2>
            <h3 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Comprehensive Care for Your Family</h3>
            <p className="text-slate-600 text-lg">We offer a wide range of medical services to ensure you and your loved ones receive the best possible care under one roof.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: <Stethoscope size={28} className="text-blue-600" />, title: 'General Practice', desc: 'Routine check-ups, preventive care, and treatment for common illnesses to keep you healthy.', color: 'bg-blue-50' },
              { icon: <HeartPulse size={28} className="text-teal-600" />, title: 'Cardiology', desc: 'Advanced heart care including diagnostics, treatment, and ongoing management of cardiovascular conditions.', color: 'bg-teal-50' },
              { icon: <Activity size={28} className="text-indigo-600" />, title: 'Neurology', desc: 'Expert care for disorders of the nervous system, brain, and spinal cord with state-of-the-art diagnostics.', color: 'bg-indigo-50' },
              { icon: <Users size={28} className="text-rose-600" />, title: 'Pediatrics', desc: 'Compassionate, specialized care for infants, children, and adolescents in a welcoming environment.', color: 'bg-rose-50' },
              { icon: <Activity size={28} className="text-amber-600" />, title: 'Orthopedics', desc: 'Treatment for bone, joint, and muscle conditions, from sports injuries to joint replacement.', color: 'bg-amber-50' },
              { icon: <Shield size={28} className="text-emerald-600" />, title: 'Preventive Care', desc: 'Screenings, vaccinations, and personalized health plans to prevent illness before it starts.', color: 'bg-emerald-50' },
            ].map((service, index) => (
              <Card key={index} className="border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
                <CardContent className="p-8">
                  <div className={`w-14 h-14 rounded-2xl ${service.color} flex items-center justify-center mb-6`}>
                    {service.icon}
                  </div>
                  <h4 className="text-xl font-bold text-slate-900 mb-3">{service.title}</h4>
                  <p className="text-slate-600 mb-6 leading-relaxed">
                    {service.desc}
                  </p>
                  <Link href="#" className="inline-flex items-center text-sm font-semibold text-teal-600 hover:text-teal-700 group">
                    Learn more
                    <ArrowRight className="ml-1 w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT US SECTION */}
      <section id="about" className="py-24 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <div className="lg:w-1/2 relative">
              <div className="aspect-square md:aspect-[4/3] rounded-3xl overflow-hidden bg-slate-200 relative">
                <img src="https://images.unsplash.com/photo-1551076805-e18690c5e561?q=80&w=2000&auto=format&fit=crop" alt="Modern Clinic" className="object-cover w-full h-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent"></div>
              </div>
              <div className="absolute -bottom-8 -right-8 bg-white p-6 rounded-2xl shadow-xl hidden md:block">
                <div className="flex items-center gap-4">
                  <div className="bg-teal-100 text-teal-600 p-3 rounded-full">
                    <CheckCircle size={24} />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-slate-900">15+</p>
                    <p className="text-sm text-slate-500 font-medium">Years of Excellence</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="lg:w-1/2">
              <h2 className="text-teal-600 font-semibold tracking-wide uppercase text-sm mb-3">About Us</h2>
              <h3 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">Dedicated to Providing the Highest Quality Healthcare</h3>
              <p className="text-slate-600 text-lg mb-6 leading-relaxed">
                At Garmonik Klinika, we believe that healthcare should be proactive, personalized, and easily accessible. Our facility combines world-class medical expertise with cutting-edge technology to deliver superior outcomes.
              </p>
              <p className="text-slate-600 text-lg mb-8 leading-relaxed">
                We've built a clinic environment where patients feel heard, respected, and deeply cared for at every touchpoint of their medical journey.
              </p>
              
              <ul className="space-y-4 mb-8">
                {[
                  "Patient-centered approach to all treatments",
                  "State-of-the-art diagnostic equipment",
                  "Collaborative team of specialized doctors",
                  "Seamless digital experience via patient portal"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle className="text-teal-600 mt-1 flex-shrink-0" size={20} />
                    <span className="text-slate-700 font-medium">{item}</span>
                  </li>
                ))}
              </ul>
              
              <Button className="bg-slate-900 hover:bg-slate-800 text-white rounded-full px-8 py-6 h-auto">
                Discover Our Story
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US & STATS SECTION */}
      <section className="py-24 bg-teal-900 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-teal-800/50 skew-x-12 translate-x-1/4 -z-10"></div>
        
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-teal-300 font-semibold tracking-wide uppercase text-sm mb-3">Why Choose Us</h2>
            <h3 className="text-3xl md:text-4xl font-bold mb-4">Setting the Standard in Modern Healthcare</h3>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {[
              { icon: <Clock size={32} />, title: "Zero Wait Time", desc: "Our efficient scheduling system means you're seen promptly. Your time is valuable." },
              { icon: <ShieldCheck size={32} />, title: "Top Specialists", desc: "Our doctors are leaders in their respective fields with decades of combined experience." },
              { icon: <Activity size={32} />, title: "Advanced Tech", desc: "We utilize the latest medical technologies for more accurate diagnoses and better treatments." }
            ].map((feature, idx) => (
              <div key={idx} className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white/15 transition-colors">
                <div className="text-teal-300 mb-5">{feature.icon}</div>
                <h4 className="text-xl font-bold mb-3">{feature.title}</h4>
                <p className="text-teal-100/80 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-white/20 pt-16">
            {[
              { num: "50+", label: "Expert Doctors" },
              { num: "20k+", label: "Happy Patients" },
              { num: "15+", label: "Departments" },
              { num: "100%", label: "Commitment" }
            ].map((stat, idx) => (
              <div key={idx} className="text-center">
                <p className="text-4xl md:text-5xl font-extrabold text-white mb-2">{stat.num}</p>
                <p className="text-teal-200 font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TEAM SECTION */}
      <section id="team" className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row justify-between items-end mb-16">
            <div className="max-w-2xl">
              <h2 className="text-teal-600 font-semibold tracking-wide uppercase text-sm mb-3">Our Specialists</h2>
              <h3 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Meet Our Medical Experts</h3>
              <p className="text-slate-600 text-lg">Compassionate professionals dedicated to your well-being, bringing extensive experience and specialized knowledge to every consultation.</p>
            </div>
            <Button variant="outline" className="mt-6 md:mt-0 rounded-full border-slate-200 text-slate-700">
              View All Doctors
            </Button>
          </div>

          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[
              { name: "Dr. Sarah Jenkins", role: "Chief Medical Officer", spec: "Cardiology", img: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=800&auto=format&fit=crop" },
              { name: "Dr. Michael Chen", role: "Senior Surgeon", spec: "Orthopedics", img: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=80&w=800&auto=format&fit=crop" },
              { name: "Dr. Emily Rodriguez", role: "Lead Pediatrician", spec: "Pediatrics", img: "https://images.unsplash.com/photo-1594824436951-7f12bc114014?q=80&w=800&auto=format&fit=crop" },
              { name: "Dr. James Wilson", role: "Neurologist", spec: "Neurology", img: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=800&auto=format&fit=crop" }
            ].map((doc, idx) => (
              <Card key={idx} className="border-none shadow-md overflow-hidden group">
                <div className="aspect-[4/5] overflow-hidden relative">
                  <img src={doc.img} alt={doc.name} className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center p-6">
                    <div className="flex gap-3">
                      <a href="#" className="w-10 h-10 rounded-full bg-white text-teal-600 flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors"><Link2 size={18} /></a>
                      <a href="#" className="w-10 h-10 rounded-full bg-white text-teal-600 flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors"><Mail size={18} /></a>
                    </div>
                  </div>
                </div>
                <CardContent className="p-6 text-center">
                  <p className="text-teal-600 font-semibold text-sm mb-1">{doc.spec}</p>
                  <h4 className="text-lg font-bold text-slate-900 mb-1">{doc.name}</h4>
                  <p className="text-slate-500 text-sm">{doc.role}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS SECTION */}
      <section id="testimonials" className="py-24 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-teal-600 font-semibold tracking-wide uppercase text-sm mb-3">Patient Stories</h2>
            <h3 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">What Our Patients Say</h3>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { text: "The care I received at Garmonik Klinika was exceptional. The doctors took the time to listen to my concerns and explained everything clearly.", name: "Eleanor Pena", label: "Patient" },
              { text: "From the moment I walked in, the staff was incredibly welcoming. The facility is beautiful, clean, and equipped with the latest technology.", name: "Robert Fox", label: "Patient" },
              { text: "I've been looking for a primary care physician for years and finally found the perfect match here. Highly recommend this clinic to everyone.", name: "Jane Cooper", label: "Patient" }
            ].map((review, idx) => (
              <Card key={idx} className="bg-white border-slate-100 shadow-sm p-8">
                <div className="flex text-amber-400 mb-6">
                  {[...Array(5)].map((_, i) => <Star key={i} size={18} fill="currentColor" />)}
                </div>
                <Quote className="text-teal-100 w-12 h-12 mb-4" />
                <p className="text-slate-700 italic mb-8 leading-relaxed">"{review.text}"</p>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-xl">
                    {review.name.charAt(0)}
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900">{review.name}</h5>
                    <p className="text-sm text-slate-500">{review.label}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT & APPOINTMENT SECTION */}
      <section id="contact" className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="bg-slate-900 rounded-[2.5rem] overflow-hidden flex flex-col lg:flex-row shadow-2xl">
            {/* Contact Info */}
            <div className="lg:w-5/12 p-10 md:p-16 bg-teal-900 text-white flex flex-col justify-between relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-64 h-64 bg-teal-800 rounded-full blur-3xl opacity-50"></div>
              
              <div className="relative z-10">
                <h3 className="text-3xl font-bold mb-4">Get in Touch</h3>
                <p className="text-teal-100 mb-12 text-lg">We're here to answer any questions you may have about our services or to help you schedule an appointment.</p>
                
                <div className="space-y-8">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                      <Phone className="text-teal-300" size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-teal-200 mb-1">Phone Number</p>
                      <p className="font-semibold text-xl">+1 (555) 123-4567</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                      <Mail className="text-teal-300" size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-teal-200 mb-1">Email Address</p>
                      <p className="font-semibold text-lg">contact@garmonikklinika.com</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                      <MapPin className="text-teal-300" size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-teal-200 mb-1">Clinic Location</p>
                      <p className="font-semibold text-lg">123 Health Avenue, Medical District, NY 10001</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Form */}
            <div className="lg:w-7/12 p-10 md:p-16 bg-white">
              <h3 className="text-2xl font-bold text-slate-900 mb-8">Request an Appointment</h3>
              <form className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">First Name</label>
                    <Input placeholder="John" className="h-12 border-slate-200" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Last Name</label>
                    <Input placeholder="Doe" className="h-12 border-slate-200" />
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Email</label>
                    <Input type="email" placeholder="john@example.com" className="h-12 border-slate-200" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Phone</label>
                    <Input placeholder="+1 (555) 000-0000" className="h-12 border-slate-200" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Department</label>
                  <select className="flex h-12 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2">
                    <option value="">Select a department</option>
                    <option value="general">General Practice</option>
                    <option value="cardio">Cardiology</option>
                    <option value="neuro">Neurology</option>
                    <option value="pedia">Pediatrics</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Message (Optional)</label>
                  <Textarea placeholder="How can we help you?" className="min-h-[120px] resize-none border-slate-200" />
                </div>
                
                <Button className="w-full h-14 text-lg bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20">
                  Book Appointment Now
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="py-24 bg-slate-50 border-t border-slate-100">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <div className="text-center mb-16">
            <h2 className="text-teal-600 font-semibold tracking-wide uppercase text-sm mb-3">FAQ</h2>
            <h3 className="text-3xl font-bold text-slate-900">Frequently Asked Questions</h3>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-4">
            {[
              { q: "What are your clinic hours?", a: "We are open Monday through Friday from 8:00 AM to 8:00 PM, and Saturdays from 9:00 AM to 2:00 PM. We also have a 24/7 emergency support line for our registered patients." },
              { q: "Do you accept insurance?", a: "Yes, we accept most major insurance providers. Please contact our billing department or check our patient portal to verify if your specific plan is covered." },
              { q: "How can I access my medical records?", a: "You can securely access all your medical records, test results, and visit summaries by logging into our Patient Portal using the 'Log in' button at the top of the page." },
              { q: "Can I book a same-day appointment?", a: "We reserve a limited number of slots each day for urgent needs. Please call our front desk early in the morning to check for same-day availability." }
            ].map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="bg-white border border-slate-200 rounded-xl px-6 data-[state=open]:shadow-md transition-all">
                <AccordionTrigger className="text-left font-semibold text-slate-900 hover:text-teal-600 py-6 text-lg hover:no-underline">{faq.q}</AccordionTrigger>
                <AccordionContent className="text-slate-600 leading-relaxed pb-6 text-base">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 text-slate-300 py-16 border-t border-slate-800">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center text-white">
                  <HeartPulse size={20} strokeWidth={2.5} />
                </div>
                <span className="text-xl font-bold tracking-tight text-white">Garmonik<span className="text-teal-500">Klinika</span></span>
              </div>
              <p className="mb-6 leading-relaxed text-slate-400">
                Providing exceptional healthcare services with modern technology and compassionate professionals.
              </p>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors"><Globe size={18} /></a>
                <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors"><MessageCircle size={18} /></a>
                <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors"><Share2 size={18} /></a>
              </div>
            </div>

            <div>
              <h4 className="text-white font-semibold text-lg mb-6">Quick Links</h4>
              <ul className="space-y-4">
                <li><Link href="#services" className="hover:text-teal-400 transition-colors">Our Services</Link></li>
                <li><Link href="#about" className="hover:text-teal-400 transition-colors">About Us</Link></li>
                <li><Link href="#team" className="hover:text-teal-400 transition-colors">Our Doctors</Link></li>
                <li><Link href="#contact" className="hover:text-teal-400 transition-colors">Contact Us</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold text-lg mb-6">Departments</h4>
              <ul className="space-y-4">
                <li><Link href="#" className="hover:text-teal-400 transition-colors">Cardiology</Link></li>
                <li><Link href="#" className="hover:text-teal-400 transition-colors">Neurology</Link></li>
                <li><Link href="#" className="hover:text-teal-400 transition-colors">Orthopedics</Link></li>
                <li><Link href="#" className="hover:text-teal-400 transition-colors">Pediatrics</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold text-lg mb-6">Working Hours</h4>
              <ul className="space-y-4">
                <li className="flex justify-between border-b border-slate-800 pb-2">
                  <span>Mon - Fri:</span>
                  <span className="text-white">8:00 AM - 8:00 PM</span>
                </li>
                <li className="flex justify-between border-b border-slate-800 pb-2">
                  <span>Saturday:</span>
                  <span className="text-white">9:00 AM - 2:00 PM</span>
                </li>
                <li className="flex justify-between pb-2">
                  <span>Sunday:</span>
                  <span className="text-teal-400 font-medium">Closed</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <p>&copy; {new Date().getFullYear()} Garmonik Klinika. All rights reserved.</p>
            <div className="flex gap-6">
              <Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="#" className="hover:text-white transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
