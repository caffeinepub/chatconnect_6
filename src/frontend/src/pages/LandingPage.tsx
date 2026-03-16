import { Button } from "@/components/ui/button";
import { Image, MessageCircle, Shield, Users, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import type { AppView, UserProfile } from "../types";

interface LandingPageProps {
  isDark: boolean;
  setIsDark: (v: boolean) => void;
  myProfile: UserProfile | null;
  setCurrentView: (v: AppView) => void;
}

const features = [
  {
    icon: MessageCircle,
    title: "Real-Time Messaging",
    desc: "Instant messages with read receipts, typing indicators, and emoji support.",
  },
  {
    icon: Image,
    title: "Media Sharing",
    desc: "Share photos and videos with drag-and-drop upload and inline previews.",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    desc: "Powered by Internet Identity \u2014 no passwords, fully decentralized.",
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    desc: "Built on the Internet Computer for blazing speed and reliability.",
  },
  {
    icon: Users,
    title: "Stay Connected",
    desc: "Online status, last seen, and conversation management at your fingertips.",
  },
];

export default function LandingPage({ isDark, setIsDark }: LandingPageProps) {
  const { login, loginStatus } = useInternetIdentity();
  const isLoggingIn = loginStatus === "logging-in";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/assets/generated/chatconnect-logo-transparent.dim_120x120.png"
              alt="ChatConnect"
              className="w-8 h-8"
            />
            <span className="font-bold text-xl text-foreground">
              ChatConnect
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              className="p-2 rounded-full hover:bg-muted text-muted-foreground"
            >
              {isDark ? "\u2600\ufe0f" : "\ud83c\udf19"}
            </button>
            <Button
              onClick={login}
              disabled={isLoggingIn}
              className="bg-primary text-primary-foreground hover:opacity-90"
              data-ocid="nav.login_button"
            >
              {isLoggingIn ? "Connecting..." : "Get Started"}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10">
            <div className="absolute top-20 left-1/4 w-96 h-96 rounded-full opacity-10 bg-primary blur-3xl" />
            <div className="absolute bottom-10 right-1/4 w-80 h-80 rounded-full opacity-10 bg-primary blur-3xl" />
          </div>
          <div className="max-w-4xl mx-auto px-4 py-24 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="flex justify-center mb-6">
                <img
                  src="/assets/generated/chatconnect-logo-transparent.dim_120x120.png"
                  alt="ChatConnect logo"
                  className="w-24 h-24 drop-shadow-lg"
                />
              </div>
              <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-4 tracking-tight">
                Welcome to <span className="text-primary">ChatConnect</span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
                A modern, secure messaging platform. Connect with anyone, share
                photos and videos, stay in touch \u2014 all powered by the
                Internet Computer.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  size="lg"
                  onClick={login}
                  disabled={isLoggingIn}
                  className="bg-primary text-primary-foreground hover:opacity-90 px-8 py-6 text-lg rounded-full"
                  data-ocid="nav.login_button"
                >
                  {isLoggingIn ? "Connecting..." : "Start Chatting Free"}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-4">
                No email or password required. Powered by Internet Identity.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section className="max-w-6xl mx-auto px-4 py-16">
          <motion.h2
            className="text-3xl font-bold text-center text-foreground mb-12"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            Everything you need to stay connected
          </motion.h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className="p-6 rounded-2xl bg-card border border-border shadow-xs hover:shadow-md"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -2 }}
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <f.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground text-lg mb-2">
                  {f.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {f.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="bg-primary/5 border-t border-border py-16">
          <div className="max-w-2xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Ready to connect?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join ChatConnect today and experience messaging the way it should
              be.
            </p>
            <Button
              size="lg"
              onClick={login}
              disabled={isLoggingIn}
              className="bg-primary text-primary-foreground hover:opacity-90 px-8 rounded-full"
              data-ocid="nav.login_button"
            >
              {isLoggingIn ? "Connecting..." : "Get Started"}
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>
            \u00a9 {new Date().getFullYear()}. Built with \u2764\ufe0f using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              caffeine.ai
            </a>
          </p>
          <div className="flex gap-4">
            <button type="button" className="hover:text-foreground">
              Terms of Service
            </button>
            <button type="button" className="hover:text-foreground">
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
