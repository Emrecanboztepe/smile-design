'use client'

import { motion, useScroll, useTransform } from 'framer-motion'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import Header from '../components/Header'
import {
  Sparkles,
  Zap,
  Shield,
  Star,
  ArrowRight,
  CheckCircle,
  Users,
  Clock,
  Award,
  TrendingUp,
  Camera,
  Smile,
  ChevronDown,
  Play,
  Quote,
  Check,
  Brain,
  Layers,
  Lock
} from 'lucide-react'

// Animated Counter Component
const AnimatedCounter = ({ end, duration = 2000, suffix = '' }: { end: number, duration?: number, suffix?: string }) => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let startTime: number
    let animationFrame: number

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp
      const progress = timestamp - startTime
      const percentage = Math.min(progress / duration, 1)

      const easeOutQuart = 1 - Math.pow(1 - percentage, 4)
      setCount(Math.floor(end * easeOutQuart))

      if (percentage < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }

    animationFrame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animationFrame)
  }, [end, duration])

  return <span>{count.toLocaleString('tr-TR')}{suffix}</span>
}

// Enhanced FAQ Component
const FAQItem = ({ question, answer, index }: { question: string, answer: string, index: number }) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      viewport={{ once: true }}
      className="group"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left glass-card-strong p-6 hover:bg-white/[0.08] transition-all duration-300"
      >
        <div className="flex justify-between items-start gap-4">
          <h3 className="text-lg font-semibold text-white pr-8 leading-relaxed">{question}</h3>
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="flex-shrink-0"
          >
            <ChevronDown className="h-5 w-5 text-primary" />
          </motion.div>
        </div>
        <motion.div
          initial={false}
          animate={{
            height: isOpen ? 'auto' : 0,
            opacity: isOpen ? 1 : 0,
            marginTop: isOpen ? 16 : 0
          }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="overflow-hidden"
        >
          <p className="text-neutral-300 leading-relaxed">{answer}</p>
        </motion.div>
      </button>
    </motion.div>
  )
}

// Enhanced Testimonial Card
const TestimonialCard = ({ name, role, content, rating, avatar, delay }: {
  name: string
  role: string
  content: string
  rating: number
  avatar?: string
  delay?: number
}) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay }}
    viewport={{ once: true }}
    whileHover={{ y: -8, scale: 1.02 }}
    className="glass-card-strong p-8 h-full group"
  >
    <div className="flex items-center gap-2 mb-4">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? 'text-primary fill-primary' : 'text-neutral-700'}`}
        />
      ))}
    </div>
    <Quote className="h-10 w-10 text-primary/20 mb-4" />
    <p className="text-neutral-200 mb-6 leading-relaxed text-base">{content}</p>
    <div className="flex items-center gap-3 pt-4 border-t border-white/5">
      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary via-amber-400 to-yellow-500 flex items-center justify-center text-black font-bold text-lg shadow-lg shadow-primary/20">
        {name.charAt(0)}
      </div>
      <div>
        <p className="text-white font-semibold">{name}</p>
        <p className="text-neutral-400 text-sm">{role}</p>
      </div>
    </div>
  </motion.div>
)

// Feature Card Component
const FeatureCard = ({ icon, title, description, gradient, index }: {
  icon: React.ReactNode
  title: string
  description: string
  gradient: string
  index: number
}) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay: index * 0.1 }}
    viewport={{ once: true }}
    whileHover={{ y: -8, scale: 1.02 }}
    className="glass-card group relative overflow-hidden"
  >
    <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
    <div className="relative p-8">
      <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${gradient} mb-6 shadow-lg`}>
        <div className="text-white">
          {icon}
        </div>
      </div>
      <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary transition-colors">
        {title}
      </h3>
      <p className="text-neutral-300 leading-relaxed">
        {description}
      </p>
    </div>
  </motion.div>
)

// Stats Component
const StatCard = ({ icon, value, suffix, label, delay }: {
  icon: React.ReactNode
  value: number
  suffix: string
  label: string
  delay?: number
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.8 }}
    whileInView={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.5, delay }}
    viewport={{ once: true }}
    className="glass-card p-6 text-center group hover:scale-105 transition-transform duration-300"
  >
    <div className="flex justify-center mb-3 text-primary group-hover:scale-110 transition-transform">
      {icon}
    </div>
    <div className="text-4xl md:text-5xl font-bold mb-2">
      <span className="premium-gradient-text">
        <AnimatedCounter end={value} suffix={suffix} />
      </span>
    </div>
    <div className="text-neutral-400 text-sm font-medium">{label}</div>
  </motion.div>
)

export default function HomePage() {
  const { data: session } = useSession()
  const router = useRouter()
  const { scrollYProgress } = useScroll()
  const heroOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0])
  const heroScale = useTransform(scrollYProgress, [0, 0.3], [1, 0.95])

  useEffect(() => {
    if (session) {
      router.push('/dashboard')
    }
  }, [session, router])

  if (session) {
    return null
  }

  const faqs = [
    {
      question: "DentalUX nasıl çalışır?",
      answer: "Gülümsemenizin fotoğrafını yükleyin, yapay zeka teknolojimiz diş yapınızı analiz eder ve profesyonel diş estetiği simülasyonları oluşturur. Tüm işlem 30 saniye içinde tamamlanır ve sonuçlar anında görüntülenir."
    },
    {
      question: "Sonuçlar ne kadar gerçekçi?",
      answer: "AI modelimiz 10,000+ gerçek diş estetiği vakası üzerinde eğitilmiştir. Profesyonel diş hekimlerinin onayladığı, klinik olarak doğrulanmış simülasyonlar sunuyoruz. Sonuçlarımız %95 doğruluk oranına sahiptir."
    },
    {
      question: "Verilerim güvende mi?",
      answer: "Evet, tüm verileriniz end-to-end şifreleme ile korunur. Fotoğraflarınız sadece AI analizi için kullanılır ve asla üçüncü taraflarla paylaşılmaz. KVKK ve GDPR uyumlu çalışıyoruz."
    },
    {
      question: "Kaç fotoğraf analiz edebilirim?",
      answer: "Ücretsiz hesabınızla ayda 3 analiz yapabilirsiniz. Premium üyelikle sınırsız analiz, gelişmiş özelliklere ve öncelikli desteğe erişim sağlarsınız."
    },
    {
      question: "Mobil cihazlardan kullanabilir miyim?",
      answer: "Evet, DentalUX tüm cihazlarda mükemmel çalışır. Responsive tasarımımız sayesinde telefon, tablet ve bilgisayardan sorunsuz kullanabilirsiniz. iOS ve Android uygulamalarımız da yakında yayında."
    }
  ]

  const testimonials = [
    {
      name: "Ayşe Yılmaz",
      role: "Diş Estetiği Hastası",
      content: "DentalUX sayesinde diş estetiği yaptırmadan önce nasıl görüneceğimi görebildim. Karar verme sürecim çok daha kolay oldu. Sonuç tam beklediğim gibi çıktı!",
      rating: 5
    },
    {
      name: "Mehmet Kaya",
      role: "İşletme Yöneticisi",
      content: "Profesyonel bir sunum öncesi gülüşümü geliştirmek istiyordum. DentalUX ile doğru tedaviyi seçtim ve kariyerimde fark yarattı. Kesinlikle tavsiye ederim.",
      rating: 5
    },
    {
      name: "Zeynep Demir",
      role: "Güzellik Uzmanı",
      content: "Müşterilerime önerdiğim en iyi araçlardan biri. Görselleştirme özelliği harika, sonuçlar inanılmaz gerçekçi. Danışanlarımın güveni arttı.",
      rating: 5
    }
  ]

  const features = [
    {
      icon: <Brain className="h-10 w-10" />,
      title: "Gelişmiş AI Teknolojisi",
      description: "10,000+ vaka üzerinde eğitilmiş derin öğrenme modeli ile %95 doğruluk oranı",
      gradient: "from-primary to-amber-400"
    },
    {
      icon: <Zap className="h-10 w-10" />,
      title: "Anında Sonuç",
      description: "30 saniyede profesyonel kalitede diş estetiği simülasyonu",
      gradient: "from-blue-500 to-cyan-400"
    },
    {
      icon: <Lock className="h-10 w-10" />,
      title: "Tam Güvenlik",
      description: "End-to-end şifreleme, KVKK ve GDPR uyumlu veri koruma",
      gradient: "from-purple-500 to-pink-400"
    },
    {
      icon: <Layers className="h-10 w-10" />,
      title: "Çoklu Simülasyon",
      description: "9 farklı diş tonu ve estetik seçeneği ile karşılaştırma",
      gradient: "from-green-500 to-emerald-400"
    },
    {
      icon: <Award className="h-10 w-10" />,
      title: "Profesyonel Onaylı",
      description: "Diş hekimleri tarafından test edilmiş ve sertifikalandırılmış",
      gradient: "from-orange-500 to-red-400"
    },
    {
      icon: <Camera className="h-10 w-10" />,
      title: "Kolay Kullanım",
      description: "Sadece 3 adımda hayalinizdeki gülüşe ulaşın",
      gradient: "from-pink-500 to-rose-400"
    }
  ]

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section - Modern & Glassmorphism */}
      <section className="relative overflow-hidden pt-32 pb-20 md:pt-40 md:pb-32">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            style={{ opacity: heroOpacity, scale: heroScale }}
            className="absolute inset-0"
          >
            <div className="absolute top-20 -left-20 w-72 h-72 bg-primary/20 rounded-full blur-[100px] animate-blob" />
            <div className="absolute top-40 -right-20 w-96 h-96 bg-purple-500/15 rounded-full blur-[100px] animate-blob animation-delay-2000" />
            <div className="absolute -bottom-20 left-1/2 w-80 h-80 bg-amber-500/15 rounded-full blur-[100px] animate-blob animation-delay-4000" />
          </motion.div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-5xl mx-auto"
          >
            {/* Trust Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="inline-flex items-center gap-2 glass-card-strong px-5 py-2.5 mb-8 group hover:scale-105 transition-transform"
            >
              <Award className="h-4 w-4 text-primary animate-pulse" />
              <span className="text-sm text-primary font-semibold">Türkiye'nin #1 AI Diş Estetiği Platformu</span>
            </motion.div>

            {/* Main Headline */}
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 leading-[1.1]">
              <span className="premium-gradient-text block mb-2">Hayalinizdeki</span>
              <span className="text-white">Gülüşü Keşfedin</span>
            </h1>

            {/* Subheadline */}
            <p className="text-lg md:text-2xl text-neutral-300 mb-10 leading-relaxed max-w-3xl mx-auto">
              Yapay zeka destekli profesyonel diş estetiği simülasyonu ile
              <span className="text-primary font-semibold"> sadece 30 saniyede </span>
              yeni gülüşünüzü görün
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
              <Link
                href="/auth/register"
                className="premium-btn-primary text-lg px-10 py-4 group shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/30"
              >
                <Sparkles className="h-5 w-5 mr-2 animate-spin-slow" />
                Ücretsiz Deneyin
                <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/auth/signin"
                className="premium-btn-secondary text-lg px-10 py-4 group"
              >
                <Play className="h-5 w-5 mr-2" />
                Demo İzle
              </Link>
            </div>

            {/* Trust Indicators */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap justify-center items-center gap-6 text-sm text-neutral-400"
            >
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>Kredi kartı gerektirmez</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>30 saniyede sonuç</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>%100 güvenli</span>
              </div>
            </motion.div>
          </motion.div>

          {/* Social Proof Stats */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto mt-20"
          >
            <StatCard icon={<Users className="h-7 w-7" />} value={15000} suffix="+" label="Mutlu Kullanıcı" delay={0.1} />
            <StatCard icon={<Camera className="h-7 w-7" />} value={45000} suffix="+" label="Analiz Yapıldı" delay={0.2} />
            <StatCard icon={<Star className="h-7 w-7" />} value={4.9} suffix="/5" label="Ortalama Puan" delay={0.3} />
            <StatCard icon={<Clock className="h-7 w-7" />} value={30} suffix="sn" label="Ortalama Süre" delay={0.4} />
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 md:py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neutral-900/50 to-transparent" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              <span className="premium-gradient-text">Teknoloji ve Estetik</span>
              <br />
              <span className="text-white">Bir Arada</span>
            </h2>
            <p className="text-xl text-neutral-300 max-w-3xl mx-auto">
              Yapay zeka destekli platformumuz, diş estetiği dünyasında yeni bir çağ açıyor
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {features.map((feature, index) => (
              <FeatureCard key={index} {...feature} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 md:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              <span className="premium-gradient-text">3 Basit Adım</span>
            </h2>
            <p className="text-xl text-neutral-300 max-w-2xl mx-auto">
              Hayalinizdeki gülüşe sadece 3 adım uzaklıktasınız
            </p>
          </motion.div>

          <div className="max-w-5xl mx-auto space-y-8">
            {[
              {
                step: "01",
                icon: <Camera className="h-12 w-12" />,
                title: "Fotoğraf Yükleyin",
                description: "Gülümseyerek çektiğiniz net bir fotoğrafı yükleyin. Telefon kameranız yeterli.",
                tags: ["JPG/PNG", "Max 10MB", "Anında"]
              },
              {
                step: "02",
                icon: <Brain className="h-12 w-12" />,
                title: "AI Analizi",
                description: "Gelişmiş yapay zeka algoritmalarımız gülüşünüzü analiz eder ve en uygun seçenekleri belirler.",
                tags: ["30 Saniye", "9 Ton Seçeneği", "%95 Doğruluk"]
              },
              {
                step: "03",
                icon: <Smile className="h-12 w-12" />,
                title: "Sonucu Görün",
                description: "Profesyonel diş estetiği simülasyonunuzu görün, karşılaştırın ve diş hekiminizle paylaşın.",
                tags: ["HD Kalite", "Karşılaştırma", "Kolay Paylaşım"]
              }
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                viewport={{ once: true }}
                className="relative"
              >
                <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                  {/* Step Number & Icon */}
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-primary via-amber-400 to-yellow-500 p-[2px] shadow-2xl shadow-primary/20">
                        <div className="w-full h-full rounded-3xl bg-neutral-900 flex flex-col items-center justify-center">
                          <span className="text-4xl font-bold premium-gradient-text mb-1">
                            {item.step}
                          </span>
                          <div className="text-primary">
                            {item.icon}
                          </div>
                        </div>
                      </div>
                      {index < 2 && (
                        <div className="hidden md:block absolute top-full left-1/2 -translate-x-1/2 w-[2px] h-8 bg-gradient-to-b from-primary to-transparent mt-4" />
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 glass-card-strong p-8 group hover:bg-white/[0.08] transition-all">
                    <h3 className="text-2xl md:text-3xl font-bold text-white mb-3 group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-neutral-300 text-lg mb-4 leading-relaxed">
                      {item.description}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {item.tags.map((tag, tIndex) => (
                        <span
                          key={tIndex}
                          className="inline-flex items-center gap-1.5 glass-card px-3 py-1.5 text-sm group-hover:bg-primary/10 transition-colors"
                        >
                          <Check className="h-3.5 w-3.5 text-primary" />
                          <span className="text-primary font-medium">{tag}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA After Steps */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mt-16"
          >
            <Link
              href="/auth/register"
              className="premium-btn-primary text-xl px-12 py-5 inline-flex items-center shadow-2xl shadow-primary/30"
            >
              <Sparkles className="h-6 w-6 mr-2" />
              Hemen Başlayın
              <ArrowRight className="h-6 w-6 ml-2" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 md:py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neutral-900/50 to-transparent" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              <span className="premium-gradient-text">Kullanıcılarımız</span>
              <br />
              <span className="text-white">Ne Diyor?</span>
            </h2>
            <p className="text-xl text-neutral-300 max-w-2xl mx-auto">
              15,000+ mutlu kullanıcımızın deneyimlerini keşfedin
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {testimonials.map((testimonial, index) => (
              <TestimonialCard key={index} {...testimonial} delay={index * 0.1} />
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 md:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              <span className="premium-gradient-text">Sıkça Sorulan</span>
              <br />
              <span className="text-white">Sorular</span>
            </h2>
            <p className="text-xl text-neutral-300 max-w-2xl mx-auto">
              Aklınıza takılan her şeyin cevabı burada
            </p>
          </motion.div>

          <div className="max-w-4xl mx-auto space-y-3">
            {faqs.map((faq, index) => (
              <FAQItem key={index} {...faq} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-purple-500/10 to-amber-500/10" />
          <div className="absolute top-20 left-20 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-blob" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px] animate-blob animation-delay-2000" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 glass-card-strong px-6 py-3 mb-8">
              <Sparkles className="h-4 w-4 text-primary animate-pulse" />
              <span className="text-sm text-primary font-semibold">Ücretsiz Deneme • Kredi Kartı Gerektirmez</span>
            </div>

            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-8 leading-tight">
              <span className="premium-gradient-text">Hayalinizdeki Gülüşe</span>
              <br />
              <span className="text-white">Bugün Kavuşun</span>
            </h2>

            <p className="text-xl md:text-2xl text-neutral-300 mb-12 leading-relaxed">
              15,000+ kullanıcının güvendiği AI teknolojisi ile gülüşünüzün
              potansiyelini keşfedin. Ücretsiz deneyin, farkı görün.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
              <Link
                href="/auth/register"
                className="premium-btn-primary text-xl px-12 py-5 group shadow-2xl shadow-primary/30 hover:shadow-primary/40"
              >
                <Sparkles className="h-6 w-6 mr-2 animate-spin-slow" />
                Hemen Başla
                <ArrowRight className="h-6 w-6 ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/auth/signin" className="premium-btn-secondary text-xl px-12 py-5">
                Giriş Yap
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-wrap justify-center items-center gap-6 text-neutral-400 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                <span>Kredi kartı gerektirmez</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                <span>30 saniyede sonuç</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                <span>%100 güvenli</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                <span>KVKK uyumlu</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12 bg-neutral-900/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-8 w-8 text-primary animate-pulse" />
                <span className="text-2xl font-bold premium-gradient-text">DentalUX</span>
              </div>
              <p className="text-neutral-400 leading-relaxed mb-6 max-w-sm">
                Yapay zeka destekli diş estetiği simülasyonu ile hayalinizdeki gülüşü keşfedin.
              </p>
              <div className="flex items-center gap-4">
                <Link href="#" className="text-neutral-400 hover:text-primary transition-colors p-2 rounded-lg hover:bg-white/5">
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                </Link>
                <Link href="#" className="text-neutral-400 hover:text-primary transition-colors p-2 rounded-lg hover:bg-white/5">
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" /></svg>
                </Link>
                <Link href="#" className="text-neutral-400 hover:text-primary transition-colors p-2 rounded-lg hover:bg-white/5">
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" /></svg>
                </Link>
              </div>
            </div>

            {/* Links */}
            <div>
              <h3 className="text-white font-semibold mb-4">Ürün</h3>
              <ul className="space-y-2">
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">Özellikler</Link></li>
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">Fiyatlandırma</Link></li>
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">Nasıl Çalışır</Link></li>
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">Demo</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-white font-semibold mb-4">Destek</h3>
              <ul className="space-y-2">
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">Yardım Merkezi</Link></li>
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">İletişim</Link></li>
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">Gizlilik</Link></li>
                <li><Link href="#" className="text-neutral-400 hover:text-primary transition-colors">Şartlar</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-neutral-400 text-sm">
              © 2026 DentalUX. Tüm hakları saklıdır.
            </p>
            <div className="flex items-center gap-4 text-neutral-400 text-sm">
              <Link href="#" className="hover:text-primary transition-colors">Gizlilik Politikası</Link>
              <span>•</span>
              <Link href="#" className="hover:text-primary transition-colors">Kullanım Şartları</Link>
              <span>•</span>
              <Link href="#" className="hover:text-primary transition-colors">KVKK</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}