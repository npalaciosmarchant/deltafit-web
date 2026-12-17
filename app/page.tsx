import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Programs from "@/components/Programs";
import Motivation from "@/components/Motivation";
import Plans from "@/components/Plans";
import Facilities from "@/components/Facilities";
import Community from "@/components/Community";
import AppSection from "@/components/AppSection";
import FAQ from "@/components/FAQ";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import AccessPanel from "@/components/AccessPanel";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="contenido">
        <Hero />
        <About />
        <Programs />
        <Motivation />
        <Plans />
        <Facilities />
        <Community />
        <AppSection />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
      <WhatsAppButton />
      <AccessPanel />
    </>
  );
}
