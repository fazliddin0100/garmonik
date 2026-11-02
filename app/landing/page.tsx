import Benefits from '@/components/landing/Benefits';
import BookingForm from '@/components/landing/BookingForm';
import Doctors from '@/components/landing/Doctors';
import FAQ from '@/components/landing/FAQ';
import Footer from '@/components/landing/Footer';
import Header from '@/components/landing/Header';
import Hero from '@/components/landing/Hero';
import Prices from '@/components/landing/Prices';
import Reviews from '@/components/landing/Reviews';
import Services from '@/components/landing/Services';

export default function LandingPage() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Services />
        <Doctors />
        <Benefits />
        <Reviews />
        <Prices />
        <BookingForm />
        <FAQ />
      </main>
      <Footer />
    </>
  );
}
