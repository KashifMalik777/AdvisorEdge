"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  TrendingUp,
  Shield,
  Users,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  Star,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Shield,
    title: "SEBI Verified Advisors",
    description:
      "All advisors are verified with valid SEBI certification ensuring trustworthy recommendations.",
  },
  {
    icon: TrendingUp,
    title: "Real-Time Trade Signals",
    description:
      "Get instant notifications when advisors publish new trade signals with entry, target, and stop-loss.",
  },
  {
    icon: BarChart3,
    title: "Performance Analytics",
    description:
      "Track advisor performance with detailed metrics including win rate, ROI, and risk analysis.",
  },
  {
    icon: Users,
    title: "Copy Trading",
    description:
      "Easily copy trades from top-performing advisors directly to your portfolio with one click.",
  },
];

const stats = [
  { value: "20+", label: "Verified Advisors" },
  { value: "200+", label: "Trade Signals" },
  { value: "72%", label: "Avg Win Rate" },
  { value: "18%", label: "Avg ROI" },
];

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      {/* Hero Background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[800px] w-[800px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-[600px] w-[600px] rounded-full bg-indigo-600/15 blur-[100px]" />
        <div className="absolute left-0 top-1/2 h-[400px] w-[400px] rounded-full bg-purple-600/10 blur-[80px]" />
      </div>

      {/* Hero Section */}
      <section className="container mx-auto px-4 pb-20 pt-16">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-4xl text-center"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-4 py-2 text-sm text-violet-400">
            <Zap className="h-4 w-4" />
            India&apos;s Premier Trading Advisory Platform
          </div>
          <h1 className="mb-6 text-5xl font-bold leading-tight tracking-tight md:text-6xl lg:text-7xl">
            Trade Smarter with{" "}
            <span className="gradient-text">Verified Advisors</span>
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-gray-400 md:text-xl">
            Connect with SEBI-certified trading experts, copy their trades, and
            grow your portfolio with real-time signals and transparent
            performance metrics.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/auth/signup">
              <Button size="lg" className="h-12 px-8 text-base">
                Start Trading
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/investor/marketplace">
              <Button variant="outline" size="lg" className="h-12 px-8 text-base">
                Explore Advisors
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mt-20 grid max-w-4xl grid-cols-2 gap-8 md:grid-cols-4"
        >
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-4xl font-bold text-white">{stat.value}</div>
              <div className="mt-1 text-sm text-gray-400">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">
            Why Choose AdvisorEdge?
          </h2>
          <p className="mx-auto max-w-2xl text-gray-400">
            We provide a transparent, data-driven platform that connects
            investors with verified trading experts.
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
            >
              <Card className="glass-card group h-full transition-all hover:-translate-y-1 hover:border-violet-500/30">
                <CardContent className="p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/20 to-indigo-600/20 text-violet-400 transition-all group-hover:from-violet-600 group-hover:to-indigo-600 group-hover:text-white">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                  <p className="text-sm text-gray-400">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="container mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">How It Works</h2>
          <p className="mx-auto max-w-2xl text-gray-400">
            Get started in three simple steps
          </p>
        </motion.div>

        <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Create Account",
              description: "Sign up as an investor or advisor in minutes",
            },
            {
              step: "02",
              title: "Find Advisors",
              description: "Browse verified advisors based on performance metrics",
            },
            {
              step: "03",
              title: "Copy Trades",
              description: "Subscribe and copy trades directly to your portfolio",
            },
          ].map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="relative text-center"
            >
              <div className="mb-4 text-5xl font-bold text-violet-600/30">
                {item.step}
              </div>
              <h3 className="mb-2 text-xl font-semibold">{item.title}</h3>
              <p className="text-gray-400">{item.description}</p>
              {index < 2 && (
                <div className="absolute right-0 top-8 hidden h-px w-full bg-gradient-to-r from-violet-600/50 to-transparent md:block" />
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 p-12 text-center"
        >
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-20" />
          <div className="relative">
            <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">
              Ready to Start Trading?
            </h2>
            <p className="mx-auto mb-8 max-w-xl text-violet-100">
              Join thousands of investors who trust AdvisorEdge for verified
              trading signals and expert advisory.
            </p>
            <Link href="/auth/signup">
              <Button
                size="lg"
                className="h-12 bg-white px-8 text-base text-violet-600 hover:bg-gray-100"
              >
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 bg-gray-950/50">
        <div className="container mx-auto px-4 py-12">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-8 w-8 text-violet-500" />
              <span className="text-lg font-bold">
                Advisor<span className="text-violet-400">Edge</span>
              </span>
            </div>
            <p className="text-sm text-gray-500">
              © 2026 AdvisorEdge. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
