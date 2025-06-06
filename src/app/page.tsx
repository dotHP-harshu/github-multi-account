"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Script from "next/script";

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const completedRef = useRef(0);

  const updateProgress = useCallback(() => {
    if (typeof window === "undefined") return;
    let count = 0;
    document.querySelectorAll(".step-check").forEach((btn) => {
      if (btn.classList.contains("done")) count++;
    });
    completedRef.current = count;
    setCompletedCount(count);
    const bar = document.getElementById("progressBar");
    if (bar) bar.style.width = (count / 10) * 100 + "%";
    const saved = Array.from(document.querySelectorAll(".step-check"))
      .map((c) => (c.classList.contains("done") ? "1" : "0"))
      .join("");
    localStorage.setItem("stepsDone", count > 0 ? saved : "");
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const isDark = stored
      ? stored === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");

    // Restore step states
    document.querySelectorAll(".step-check").forEach((btn) => {
      const step = btn.getAttribute("data-step");
      if (localStorage.getItem("step-" + step) === "done") {
        btn.classList.add("done");
      }
    });
    updateProgress();
    setMounted(true);

    // Show hero terminal on desktop
    const heroTerminal = document.getElementById("heroTerminal");
    if (heroTerminal && window.innerWidth >= 768) {
      heroTerminal.style.display = "block";
    }

    // Typing animation observer
    const terminals = document.querySelectorAll(".terminal-typing");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("terminal-typing");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.2 }
      );
      terminals.forEach((t) => observer.observe(t));
    } else {
      terminals.forEach((t) => t.classList.add("terminal-typing"));
    }

    // Progress rail on scroll
    const stepCards = document.querySelectorAll(".step-card");
    const progressDots = document.querySelectorAll(".progress-dot");
    const progressFill = document.getElementById("progressFill");
    const rail = document.getElementById("progressRail");
    const stepsSection = document.getElementById("steps");

    function calcMaxH() {
      if (progressDots.length < 2) return 288;
      const first = progressDots[0] as HTMLElement;
      const last = progressDots[progressDots.length - 1] as HTMLElement;
      return last.offsetTop - first.offsetTop + last.offsetHeight;
    }

    function updateRail() {
      if (!rail || stepCards.length === 0) return;
      let current = 0;
      if (stepsSection) {
        const rect = stepsSection.getBoundingClientRect();
        const sectionTop = rect.top + window.scrollY;
        const sectionHeight = stepsSection.scrollHeight - window.innerHeight;
        if (sectionHeight > 0) {
          const pct = Math.min(
            Math.max((window.scrollY - sectionTop) / sectionHeight, 0),
            1
          );
          current = Math.round(pct * 10) || 1;
        }
      }
      progressDots.forEach((dot) => {
        const n = parseInt(dot.getAttribute("data-step-nav") || "0");
        dot.classList.toggle("active", n === current);
        dot.classList.toggle("done", n < current);
      });
      const maxH = calcMaxH();
      if (progressFill) {
        progressFill.style.height =
          Math.min((current / 10) * maxH, maxH) + "px";
      }
    }

    window.addEventListener("scroll", updateRail, { passive: true });
    window.addEventListener("resize", updateRail, { passive: true });
    setTimeout(updateRail, 100);

    // Smooth scroll
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", function (e) {
        const target = document.querySelector(
          (this as HTMLAnchorElement).getAttribute("href") || ""
        );
        if (target) {
          e.preventDefault();
          const top =
            target.getBoundingClientRect().top + window.scrollY - 70;
          window.scrollTo({ top, behavior: "smooth" });
        }
      });
    });

    // Scroll reveal
    const registry: {
      el: HTMLElement;
      x: number;
      y: number;
      scale: number;
      completeAt: number;
      skipOpacity: boolean;
    }[] = [];

    function register(
      el: HTMLElement | null,
      opts?: {
        x?: number;
        y?: number;
        scale?: number;
        completeAt?: number;
        skipOpacity?: boolean;
      }
    ) {
      if (!el) return;
      opts = opts || {};
      if (!opts.skipOpacity) el.style.opacity = "0";
      el.style.willChange = "transform, opacity";
      registry.push({
        el,
        x: opts.x || 0,
        y: opts.y || 0,
        scale: opts.scale || 1,
        completeAt: opts.completeAt || 0.35,
        skipOpacity: opts.skipOpacity || false,
      });
    }

    function getProgress(el: HTMLElement) {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const traveled = vh - rect.top;
      const total = vh + rect.height;
      if (traveled <= 0) return 0;
      if (traveled >= total) return 1;
      return traveled / total;
    }

    function easeOutCubic(t: number) {
      return 1 - Math.pow(1 - t, 3);
    }

    function updateReveal() {
      for (const item of registry) {
        const raw = getProgress(item.el);
        const p = Math.min(raw / item.completeAt, 1);
        const e = easeOutCubic(p);
        item.el.style.transform = `translateX(${item.x * (1 - e)}px) translateY(${item.y * (1 - e)}px) scale(${item.scale + (1 - item.scale) * e})`;
        if (!item.skipOpacity) item.el.style.opacity = String(e);
      }
    }

    document.querySelectorAll(".step-card").forEach((card) => {
      const n = card.querySelector(".step-number") as HTMLElement;
      const c = card.querySelector(".step-content") as HTMLElement;
      const ch = card.querySelector(".step-check") as HTMLElement;
      const terms = card.querySelectorAll(".terminal");
      if (n) register(n, { x: -24, completeAt: 0.25 });
      if (c) register(c, { y: 16, completeAt: 0.3 });
      if (ch) register(ch, { scale: 0.8, completeAt: 0.35, skipOpacity: true });
      terms.forEach((t) => register(t as HTMLElement, { y: 12, completeAt: 0.4 }));
    });

    document.querySelectorAll(".section").forEach((s) => {
      const label = s.querySelector(".section-label") as HTMLElement;
      const h = s.querySelector("h2") as HTMLElement;
      if (label) register(label, { y: 12, completeAt: 0.3 });
      if (h) register(h, { y: 20, completeAt: 0.35 });
    });

    const footer = document.querySelector(".footer");
    if (footer) {
      footer.querySelectorAll("p").forEach((p) => {
        register(p as HTMLElement, { y: 12, completeAt: 0.3 });
      });
    }

    const si = document.querySelector(
      ".summary-bar .summary-inner"
    ) as HTMLElement;
    if (si) register(si, { y: 15, completeAt: 0.3, skipOpacity: true });

    let ticking = false;
    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(() => {
          updateReveal();
          ticking = false;
        });
        ticking = true;
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateReveal();

    return () => {
      window.removeEventListener("scroll", updateRail);
      window.removeEventListener("resize", updateRail);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [updateProgress]);

  function toggleTheme() {
    const isDark = !darkMode;
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }

  function handleStepCheck(e: React.MouseEvent<HTMLButtonElement>) {
    const btn = e.currentTarget;
    btn.classList.toggle("done");
    const done = btn.classList.contains("done");
    localStorage.setItem(
      "step-" + btn.getAttribute("data-step"),
      done ? "done" : ""
    );
    updateProgress();
  }

  function handleCopyCmd(text: string) {
    navigator.clipboard.writeText(text.replace(/\\n/g, "\n"));
  }

  function handleCopyAll() {
    const commands = [
      "# Step 1: Check existing keys",
      "ls ~/.ssh",
      "",
      "# Step 2: Create SSH keys",
      'ssh-keygen -t ed25519 -C "personal@example.com" -f "$HOME\\.ssh\\github_personal"',
      'ssh-keygen -t ed25519 -C "harsh@company.com" -f "$HOME\\.ssh\\github_work"',
      "",
      "# Step 3: Start SSH agent (run as Administrator)",
      "Set-Service -Name ssh-agent -StartupType Automatic",
      "Start-Service -Name ssh-agent",
      "",
      "# Step 4: Add keys",
      'ssh-add "$HOME\\.ssh\\github_personal"',
      'ssh-add "$HOME\\.ssh\\github_work"',
      "",
      "# Step 7: SSH config (see guide for template)",
      "",
      "# Step 8: Test",
      "ssh -T git@github-personal",
      "ssh -T git@github-work",
      "",
      "# Step 10: Git identity per repo",
      'git config user.name "Harsh Prajapati"',
      "git config user.email personal@example.com",
    ].join("\n");
    navigator.clipboard.writeText(commands).then(() => {
      setShowFeedback(true);
      setTimeout(() => setShowFeedback(false), 2400);
    });
  }

  function handleResetProgress() {
    document.querySelectorAll(".step-check").forEach((c) => {
      c.classList.remove("done");
      localStorage.removeItem("step-" + c.getAttribute("data-step"));
    });
    updateProgress();
  }

  return (
    <>
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/animejs/3.2.2/anime.min.js"
        strategy="afterInteractive"
        onLoad={() => {
          if (
            typeof window !== "undefined" &&
            typeof (window as Record<string, unknown>).anime !== "undefined" &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ) {
            const anime = (window as Record<string, unknown>).anime as (
              opts: Record<string, unknown>
            ) => void;
            anime.timeline = (window as Record<string, unknown>).anime
              .timeline as unknown as (
              opts: Record<string, unknown>
            ) => {
              add: (opts: Record<string, unknown>) => unknown;
            };

            // Hero page-load timeline
            if (window.innerWidth >= 768) {
              const heroEls = document.querySelectorAll(
                ".hero-deco-square, .hero-deco-line, .hero-deco-label, .hero h1, .hero-sub, .hero-actions .btn, #heroTerminal"
              );
              heroEls.forEach(
                (el) => ((el as HTMLElement).style.opacity = "0")
              );
              const tl = (anime as Function & {
                timeline: (opts: Record<string, unknown>) => {
                  add: (opts: Record<string, unknown>, offset?: string) => unknown;
                };
              }).timeline({ easing: "spring(1, 80, 10, 0)" });
              tl.add({
                targets: ".hero-deco-square",
                scale: [0, 1],
                opacity: [0, 1],
                duration: 400,
              })
                .add(
                  {
                    targets: ".hero-deco-line",
                    scaleX: [0, 1],
                    opacity: [0, 1],
                    duration: 250,
                  },
                  "-=150"
                )
                .add(
                  {
                    targets: ".hero-deco-label",
                    translateY: [12, 0],
                    opacity: [0, 1],
                    duration: 250,
                  },
                  "-=150"
                )
                .add(
                  {
                    targets: ".hero h1",
                    translateY: [40, 0],
                    opacity: [0, 1],
                    duration: 400,
                  },
                  "-=150"
                )
                .add(
                  {
                    targets: ".hero-sub",
                    translateY: [20, 0],
                    opacity: [0, 1],
                    duration: 300,
                  },
                  "-=200"
                )
                .add(
                  {
                    targets: ".hero-actions .btn",
                    translateY: [20, 0],
                    opacity: [0, 1],
                    delay: (anime as unknown as { stagger: (n: number) => unknown })
                      .stagger
                      ? (anime as unknown as { stagger: (n: number) => unknown })
                          .stagger(80)
                      : 80,
                    duration: 300,
                  },
                  "-=200"
                )
                .add(
                  {
                    targets: "#heroTerminal",
                    scale: [0.92, 1],
                    opacity: [0, 1],
                    duration: 400,
                    easing: "spring(1, 50, 12, 0)",
                  },
                  "-=250"
                );
            }
          }
        }}
      />

      <div
        className="copy-all-feedback"
        style={{
          opacity: showFeedback ? 1 : 0,
          transform: showFeedback
            ? "translateX(-50%) translateY(0)"
            : "translateX(-50%) translateY(100px)",
          transition: "opacity 200ms, transform 200ms",
        }}
      >
        Copied to clipboard
      </div>

      {/* NAV */}
      <nav className="nav-bar" role="navigation" aria-label="Main navigation">
        <div className="container">
          <div className="nav-inner">
            <a href="#hero" className="nav-brand">
              <span className="sr-only">Home</span>
              <span>~/github-setup</span>
            </a>
            <div className="nav-links">
              <a href="#steps" className="nav-link">
                Guide
              </a>
              <a href="#structure" className="nav-link">
                Layout
              </a>
              <a href="#config" className="nav-link">
                Config
              </a>
              <a href="#troubleshooting" className="nav-link">
                Troubleshoot
              </a>
              <a href="#faq" className="nav-link">
                FAQ
              </a>
              <button
                className="theme-toggle"
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
              >
                <svg
                  className="moon-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
                <svg
                  className="sun-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="4.22" x2="19.78" y2="5.64" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main>
        {/* HERO */}
        <section id="hero" className="hero">
          <div className="container">
            <p className="hero-label">Step-by-step guide &mdash; 10 steps</p>
            <div className="hero-grid">
              <div>
                <div className="hero-decorative">
                  <span className="hero-deco-square" />
                  <span className="hero-deco-line" />
                  <span className="hero-deco-label">
                    One machine, two accounts
                  </span>
                </div>
                <h1>
                  Multi-Account
                  <br />
                  GitHub SSH
                </h1>
                <p className="hero-sub">
                  If you have ever pushed to the wrong account or got a
                  &quot;permission denied&quot; message, this guide is for you.
                  Separate SSH keys for personal and work GitHub &mdash; one
                  machine, zero conflicts.
                </p>
                <div className="hero-actions">
                  <a href="#steps" className="btn btn-primary">
                    Start the guide &darr;
                  </a>
                  <a href="#structure" className="btn btn-secondary">
                    Directory layout
                  </a>
                </div>
              </div>

              <div className="terminal" style={{ display: "none" }} id="heroTerminal">
                <div className="terminal-header">
                  <div className="terminal-dots">
                    <span className="terminal-dot red" />
                    <span className="terminal-dot yellow" />
                    <span className="terminal-dot green" />
                  </div>
                  <span className="terminal-title">github-multi-setup</span>
                </div>
                <pre className="terminal-body">
                  <span className="comment"># Final verification</span>
                  {"\n"}
                  <span className="prompt">&gt;</span> ssh -T git@github-personal
                  {"\n"}
                  <span className="output">
                    Hi harsh-personal! You have successfully
                  </span>
                  {"\n"}
                  <span className="output">
                    authenticated, but GitHub does not provide
                  </span>
                  {"\n"}
                  <span className="output">shell access.</span>
                  {"\n"}
                  <span className="prompt" style={{ opacity: 0.7 }}>
                    &gt;
                  </span>{" "}
                  <span className="comment">
                    # Both accounts work. No conflicts.
                  </span>
                </pre>
              </div>
            </div>
          </div>
        </section>

        <hr className="rule-thick" />

        {/* PROBLEM */}
        <section id="problem" className="section texture-dotgrid">
          <div className="container">
            <div className="grid-2">
              <div>
                <h2>
                  One machine, two accounts, zero conflicts
                </h2>
                <p
                  className="text-muted"
                  style={{ marginTop: "1rem", fontSize: "1.05rem" }}
                >
                  By default, SSH uses a single key for all connections. When you
                  have a personal GitHub account and a work GitHub account, SSH
                  tries the wrong key and authentication fails. Git rejects the
                  push.
                </p>
                <p
                  className="text-muted"
                  style={{ marginTop: "1rem" }}
                >
                  The fix is simple: create a dedicated SSH key for each account
                  and wire them up in your SSH config file. This works with Git,
                  VS Code, terminals, and any tool that speaks SSH.
                </p>
              </div>

              <div
                aria-label="Connection diagram"
                className="w-full"
                style={{ maxWidth: "360px", margin: "0 auto" }}
              >
                <svg
                  viewBox="0 0 320 220"
                  className="w-full"
                  style={{ width: "100%", height: "auto" }}
                >
                  <rect
                    x="10"
                    y="10"
                    width="140"
                    height="40"
                    className="diagram-box"
                  />
                  <text x="80" y="30" className="diagram-text">
                    Personal GitHub
                  </text>
                  <rect
                    x="10"
                    y="80"
                    width="140"
                    height="36"
                    className="diagram-box"
                  />
                  <text x="80" y="98" className="diagram-label">
                    ~/.ssh/github_personal
                  </text>
                  <line
                    x1="80"
                    y1="50"
                    x2="80"
                    y2="80"
                    className="diagram-line"
                  />
                  <polygon
                    points="80,84 76,76 84,76"
                    fill="var(--border)"
                  />
                  <rect
                    x="170"
                    y="10"
                    width="140"
                    height="40"
                    className="diagram-box"
                  />
                  <text x="240" y="30" className="diagram-text">
                    Work GitHub
                  </text>
                  <rect
                    x="170"
                    y="80"
                    width="140"
                    height="36"
                    className="diagram-box"
                  />
                  <text x="240" y="98" className="diagram-label">
                    ~/.ssh/github_work
                  </text>
                  <line
                    x1="240"
                    y1="50"
                    x2="240"
                    y2="80"
                    className="diagram-line"
                  />
                  <polygon
                    points="240,84 236,76 244,76"
                    fill="var(--border)"
                  />
                  <rect
                    x="50"
                    y="155"
                    width="220"
                    height="36"
                    className="diagram-box"
                    strokeDasharray="4"
                    stroke="var(--border)"
                    fill="var(--bg)"
                  />
                  <text x="160" y="173" className="diagram-text">
                    ~/.ssh/config (routing)
                  </text>
                  <line
                    x1="80"
                    y1="116"
                    x2="120"
                    y2="155"
                    className="diagram-line"
                  />
                  <line
                    x1="240"
                    y1="116"
                    x2="200"
                    y2="155"
                    className="diagram-line"
                  />
                  <polygon
                    points="122,153 114,150 118,158"
                    fill="var(--border)"
                  />
                  <polygon
                    points="198,153 206,150 202,158"
                    fill="var(--border)"
                  />
                  <text x="80" y="205" className="diagram-label">
                    github_personal key
                  </text>
                  <text x="240" y="205" className="diagram-label">
                    github_work key
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </section>

        <hr className="rule-thick" />

        {/* STEPS */}
        <section id="steps" className="section">
          <div className="container">
            <p className="section-label">The complete walkthrough</p>
            <h2 style={{ marginBottom: "0.5rem" }}>
              From zero to two accounts in ten steps
            </h2>
            <p
              className="text-muted max-w-prose"
              style={{ marginBottom: "3rem", fontSize: "1.05rem" }}
            >
              Each step shows the exact command to run. Code blocks have a copy
              button. Mark steps complete as you go.
            </p>

            {/* Step 1 */}
            <div className="step-card" id="step-1" data-step="1">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="1"
                  aria-label="Mark step 1 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">01</div>
                <div className="step-content">
                  <h3>Check what you already have</h3>
                  <p className="desc">
                    Look inside <code className="code-inline">~/.ssh</code> to
                    see what SSH keys already exist. You might already have a
                    default pair from a previous setup.
                  </p>
                  <div className="terminal terminal-typing">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">PowerShell</span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() => handleCopyCmd("ls ~/.ssh")}
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ls ~/.ssh
                      </span>
                      {"\n"}
                      <span className="cursor-blink" />
                    </pre>
                  </div>
                  <div
                    className="terminal"
                    style={{ opacity: 0.6, marginTop: "0.5rem" }}
                  >
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">Expected output</span>
                    </div>
                    <pre className="terminal-body">
                      <span className="output">
                        id_ed25519 id_ed25519.pub
                      </span>
                    </pre>
                  </div>
                  <details className="why-details">
                    <summary className="why-summary">
                      <svg
                        className="why-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      Why check first?
                    </summary>
                    <div className="why-content">
                      SSH keys are like house keys. If you already have one, you
                      can reuse it or leave it alone. But for multi-account
                      setups, creating named keys (github_personal, github_work)
                      is cleaner than sharing one key across both accounts.
                    </div>
                  </details>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 2 */}
            <div className="step-card" id="step-2" data-step="2">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="2"
                  aria-label="Mark step 2 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">02</div>
                <div className="step-content">
                  <h3>Create separate SSH keys</h3>
                  <p className="desc">
                    Generate a dedicated key for each account. The{" "}
                    <code
                      className="code-inline"
                      data-tip="Specifies the file path for the new key"
                    >
                      -f
                    </code>{" "}
                    flag names the file. The{" "}
                    <code
                      className="code-inline"
                      data-tip="Adds a comment label to the key"
                    >
                      -C
                    </code>{" "}
                    flag adds a label so you can identify keys later.
                  </p>
                  <div className="terminal terminal-typing">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">PowerShell</span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() =>
                          handleCopyCmd(
                            'ssh-keygen -t ed25519 -C "personal@example.com" -f "$HOME\\.ssh\\github_personal"'
                          )
                        }
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ssh-keygen -t ed25519
                        -C &quot;personal@example.com&quot;{" "}
                        <span className="prompt" style={{ opacity: 0.6 }}>
                          \
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.5s" } as React.CSSProperties}
                      >
                        {"    "}-f &quot;$HOME\.ssh\github_personal&quot;
                      </span>
                      {"\n"}
                      <span className="cursor-blink" />
                    </pre>
                  </div>
                  <div
                    className="terminal terminal-typing"
                    style={{ marginTop: "0.5rem" }}
                  >
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">PowerShell</span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() =>
                          handleCopyCmd(
                            'ssh-keygen -t ed25519 -C "harsh@company.com" -f "$HOME\\.ssh\\github_work"'
                          )
                        }
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ssh-keygen -t ed25519
                        -C &quot;harsh@company.com&quot;{" "}
                        <span className="prompt" style={{ opacity: 0.6 }}>
                          \
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.5s" } as React.CSSProperties}
                      >
                        {"    "}-f &quot;$HOME\.ssh\github_work&quot;
                      </span>
                      {"\n"}
                      <span className="cursor-blink" />
                    </pre>
                  </div>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 3 */}
            <div className="step-card" id="step-3" data-step="3">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="3"
                  aria-label="Mark step 3 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">03</div>
                <div className="step-content">
                  <h3>Start the SSH agent</h3>
                  <p className="desc">
                    The SSH agent holds your keys in memory so you do not type
                    your passphrase on every connection. It runs as a Windows
                    service.
                  </p>
                  <div className="terminal terminal-typing">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">
                        PowerShell (Administrator)
                      </span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() =>
                          handleCopyCmd(
                            "Set-Service -Name ssh-agent -StartupType Automatic; Start-Service -Name ssh-agent"
                          )
                        }
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.1s" } as React.CSSProperties}
                      >
                        <span className="comment"># Check status</span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.4s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> Get-Service ssh-agent
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.8s" } as React.CSSProperties}
                      >
                        <span className="output">Stopped</span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.1s" } as React.CSSProperties}
                      >
                        <span className="prompt" style={{ opacity: 0 }}>
                          &gt;
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.3s" } as React.CSSProperties}
                      >
                        <span className="comment">
                          # Start and enable automatic startup
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.7s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> Set-Service -Name
                        ssh-agent -StartupType Automatic
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "2.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> Start-Service -Name
                        ssh-agent
                      </span>
                      {"\n"}
                      <span className="cursor-blink" />
                    </pre>
                  </div>
                  <details className="why-details">
                    <summary className="why-summary">
                      <svg
                        className="why-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      Why Administrator?
                    </summary>
                    <div className="why-content">
                      Changing a Windows service startup type requires
                      elevation. Run PowerShell as Administrator once to set it.
                      After that, the agent starts automatically on every boot
                      and you never need admin rights again.
                    </div>
                  </details>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 4 */}
            <div className="step-card" id="step-4" data-step="4">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="4"
                  aria-label="Mark step 4 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">04</div>
                <div className="step-content">
                  <h3>Add keys to the agent</h3>
                  <p className="desc">
                    Load both private keys into the running SSH agent so it can
                    offer them when connecting to GitHub.
                  </p>
                  <div className="terminal terminal-typing">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">PowerShell</span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() =>
                          handleCopyCmd(
                            'ssh-add "$HOME\\.ssh\\github_personal"; ssh-add "$HOME\\.ssh\\github_work"'
                          )
                        }
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ssh-add
                        &quot;$HOME\.ssh\github_personal&quot;
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.5s" } as React.CSSProperties}
                      >
                        <span className="output">
                          Identity added: github_personal
                          (personal@example.com)
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.9s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ssh-add
                        &quot;$HOME\.ssh\github_work&quot;
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.3s" } as React.CSSProperties}
                      >
                        <span className="output">
                          Identity added: github_work (harsh@company.com)
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.7s" } as React.CSSProperties}
                      >
                        <span className="prompt" style={{ opacity: 0 }}>
                          &gt;
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.9s" } as React.CSSProperties}
                      >
                        <span className="comment"># Verify</span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "2.2s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ssh-add -l
                      </span>
                      {"\n"}
                      <span className="cursor-blink" />
                    </pre>
                  </div>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 5 */}
            <div className="step-card" id="step-5" data-step="5">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="5"
                  aria-label="Mark step 5 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">05</div>
                <div className="step-content">
                  <h3>Copy your public keys</h3>
                  <p className="desc">
                    The <code className="code-inline">.pub</code> file is your
                    public key, safe to share. You give this to GitHub so it
                    knows which computer is connecting.
                  </p>
                  <div className="terminal terminal-typing">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">PowerShell</span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() =>
                          handleCopyCmd(
                            'Get-Content "$HOME\\.ssh\\github_personal.pub"'
                          )
                        }
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> Get-Content
                        &quot;$HOME\.ssh\github_personal.pub&quot;
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.5s" } as React.CSSProperties}
                      >
                        <span className="output">
                          ssh-ed25519 AAAAC3... personal@example.com
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.9s" } as React.CSSProperties}
                      >
                        <span className="prompt" style={{ opacity: 0 }}>
                          &gt;
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> Get-Content
                        &quot;$HOME\.ssh\github_work.pub&quot;
                      </span>
                      {"\n"}
                      <span className="cursor-blink" />
                    </pre>
                  </div>
                  <p
                    className="text-muted"
                    style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}
                  >
                    Select the output of each command and copy it. Keep these
                    accessible for the next step.
                  </p>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 6 */}
            <div className="step-card" id="step-6" data-step="6">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="6"
                  aria-label="Mark step 6 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">06</div>
                <div className="step-content">
                  <h3>Add keys to GitHub</h3>
                  <p className="desc">
                    For each GitHub account, go to <strong>Settings</strong>{" "}
                    &rarr; <strong>SSH and GPG keys</strong> and click{" "}
                    <strong>New SSH key</strong>. Paste the corresponding public
                    key.
                  </p>
                  <div className="grid-2" style={{ gap: "1rem" }}>
                    <div className="card card-hover">
                      <p
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.65rem",
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: "0.1em",
                          marginBottom: "0.25rem",
                        }}
                      >
                        Personal account
                      </p>
                      <p
                        className="card-text"
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.78rem",
                          color: "var(--fg-muted)",
                        }}
                      >
                        github_personal.pub
                      </p>
                    </div>
                    <div className="card card-hover">
                      <p
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.65rem",
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: "0.1em",
                          marginBottom: "0.25rem",
                        }}
                      >
                        Work account
                      </p>
                      <p
                        className="card-text"
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.78rem",
                          color: "var(--fg-muted)",
                        }}
                      >
                        github_work.pub
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 7 */}
            <div className="step-card" id="step-7" data-step="7">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="7"
                  aria-label="Mark step 7 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">07</div>
                <div className="step-content">
                  <h3>Configure SSH aliases</h3>
                  <p className="desc">
                    This is the heart of the setup. The SSH config file tells SSH
                    which key to use for which connection. Create or edit{" "}
                    <code className="code-inline">~/.ssh/config</code>.
                  </p>
                  <div className="terminal">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">~/.ssh/config</span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() =>
                          handleCopyCmd(
                            "# Personal account\nHost github-personal\n    HostName github.com\n    User git\n    IdentityFile ~/.ssh/github_personal\n    IdentitiesOnly yes\n\n# Work account\nHost github-work\n    HostName github.com\n    User git\n    IdentityFile ~/.ssh/github_work\n    IdentitiesOnly yes"
                          )
                        }
                      >
                        Copy config
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span className="output">
{`# Personal account
Host github-personal
    HostName github.com
    User git
    IdentityFile ~/.ssh/github_personal
    IdentitiesOnly yes

# Work account
Host github-work
    HostName github.com
    User git
    IdentityFile ~/.ssh/github_work
    IdentitiesOnly yes`}
                      </span>
                    </pre>
                  </div>
                  <p className="desc" style={{ marginTop: "0.5rem" }}>
                    <code
                      className="code-inline"
                      data-tip="Only offer the specified key, not all loaded keys"
                    >
                      IdentitiesOnly yes
                    </code>{" "}
                    is critical: it prevents SSH from trying every key it has,
                    which would cause authentication conflicts.
                  </p>
                  <details className="why-details">
                    <summary className="why-summary">
                      <svg
                        className="why-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      How aliases work
                    </summary>
                    <div className="why-content">
                      When you run{" "}
                      <code className="code-inline">
                        ssh -T git@github-personal
                      </code>
                      , SSH looks at the Host line in your config and matches
                      &quot;github-personal&quot;. It then uses the IdentityFile,
                      User, and HostName from that block. The connection goes to
                      github.com but with your personal key. The alias is just a
                      local label; the real destination is always github.com.
                    </div>
                  </details>

                  <div className="team-tip" style={{ marginTop: "1rem" }}>
                    <p className="team-tip-title">For teams</p>
                    <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>
                      Share this config file across your team via a dotfiles
                      repository. Commit{" "}
                      <code className="code-inline">~/.ssh/config</code> to a
                      private dotfiles repo and let teammates symlink or copy
                      it. Each person replaces the{" "}
                      <code className="code-inline">IdentityFile</code> paths
                      with their own keys.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 8 */}
            <div className="step-card" id="step-8" data-step="8">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="8"
                  aria-label="Mark step 8 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">08</div>
                <div className="step-content">
                  <h3>Test each account</h3>
                  <p className="desc">
                    This is the satisfying part. Each alias should connect and
                    GitHub should greet the correct user.
                  </p>
                  <div className="terminal terminal-typing">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red" />
                        <span className="terminal-dot yellow" />
                        <span className="terminal-dot green" />
                      </div>
                      <span className="terminal-title">PowerShell</span>
                      <button
                        className="terminal-copy-btn"
                        onClick={() =>
                          handleCopyCmd("ssh -T git@github-personal")
                        }
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="terminal-body">
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.1s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ssh -T
                        git@github-personal
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "0.6s" } as React.CSSProperties}
                      >
                        <span className="output">
                          Hi harsh-personal! You have successfully
                          authenticated...
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.1s" } as React.CSSProperties}
                      >
                        <span className="prompt" style={{ opacity: 0 }}>
                          &gt;
                        </span>
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.3s" } as React.CSSProperties}
                      >
                        <span className="prompt">&gt;</span> ssh -T
                        git@github-work
                      </span>
                      {"\n"}
                      <span
                        className="type-line block"
                        style={{ "--delay": "1.8s" } as React.CSSProperties}
                      >
                        <span className="output">
                          Hi harsh-work! You have successfully authenticated...
                        </span>
                      </span>
                      {"\n"}
                      <span className="cursor-blink" />
                    </pre>
                  </div>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 9 */}
            <div className="step-card" id="step-9" data-step="9">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="9"
                  aria-label="Mark step 9 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">09</div>
                <div className="step-content">
                  <h3>Clone repositories</h3>
                  <p className="desc">
                    Replace <code className="code-inline">github.com</code> in
                    the clone URL with your alias. Git uses the alias to pick the
                    right key automatically.
                  </p>
                  <div className="grid-2" style={{ gap: "1rem" }}>
                    <div className="terminal terminal-typing">
                      <div className="terminal-header">
                        <div className="terminal-dots">
                          <span className="terminal-dot red" />
                          <span className="terminal-dot yellow" />
                          <span className="terminal-dot green" />
                        </div>
                        <span className="terminal-title">Personal</span>
                        <button
                          className="terminal-copy-btn"
                          onClick={() =>
                            handleCopyCmd(
                              "git clone git@github-personal:harsh-personal/myproject.git"
                            )
                          }
                        >
                          Copy
                        </button>
                      </div>
                      <pre className="terminal-body">
                        <span
                          className="type-line block"
                          style={
                            { "--delay": "0.1s" } as React.CSSProperties
                          }
                        >
                          <span className="prompt">&gt;</span> git clone
                          git@github-personal:
                          <span className="output">
                            harsh-personal/myproject.git
                          </span>
                        </span>
                        {"\n"}
                        <span className="cursor-blink" />
                      </pre>
                    </div>
                    <div className="terminal terminal-typing">
                      <div className="terminal-header">
                        <div className="terminal-dots">
                          <span className="terminal-dot red" />
                          <span className="terminal-dot yellow" />
                          <span className="terminal-dot green" />
                        </div>
                        <span className="terminal-title">Work</span>
                        <button
                          className="terminal-copy-btn"
                          onClick={() =>
                            handleCopyCmd(
                              "git clone git@github-work:harsh-work/company-project.git"
                            )
                          }
                        >
                          Copy
                        </button>
                      </div>
                      <pre className="terminal-body">
                        <span
                          className="type-line block"
                          style={
                            { "--delay": "0.1s" } as React.CSSProperties
                          }
                        >
                          <span className="prompt">&gt;</span> git clone
                          git@github-work:
                          <span className="output">
                            harsh-work/company-project.git
                          </span>
                        </span>
                        {"\n"}
                        <span className="cursor-blink" />
                      </pre>
                    </div>
                  </div>
                  <details className="why-details">
                    <summary className="why-summary">
                      <svg
                        className="why-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      What about existing repos?
                    </summary>
                    <div className="why-content">
                      If you already have a cloned repo using{" "}
                      <code className="code-inline">
                        git@github.com:...
                      </code>
                      , update its remote:{" "}
                      <code className="code-inline">
                        git remote set-url origin
                        git@github-alias:user/repo.git
                      </code>
                      . Or use{" "}
                      <code className="code-inline">insteadOf</code> in your Git
                      config to redirect all{" "}
                      <code className="code-inline">
                        git@github.com
                      </code>{" "}
                      URLs to a specific alias automatically.
                    </div>
                  </details>

                  <div className="team-tip" style={{ marginTop: "1rem" }}>
                    <p className="team-tip-title">For CI/CD</p>
                    <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>
                      For GitHub Actions or other CI tools, use deploy keys
                      instead of personal SSH keys. Each repository gets its own
                      deploy key with read-only or write-only access. Never share
                      personal SSH keys with CI pipelines.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <hr className="step-divider" />

            {/* Step 10 */}
            <div className="step-card" id="step-10" data-step="10">
              <div className="step-inner">
                <button
                  className="step-check"
                  data-step="10"
                  aria-label="Mark step 10 complete"
                  onClick={handleStepCheck}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="0" />
                    <path className="check-path" d="M8 12l3 3 5-5" />
                  </svg>
                </button>
                <div className="step-number">10</div>
                <div className="step-content">
                  <h3>Set Git identity per repo</h3>
                  <p className="desc">
                    Your commits need the right author name and email. Set these
                    per repository so personal commits stay personal and work
                    commits stay at work.
                  </p>
                  <div className="grid-2" style={{ gap: "1rem" }}>
                    <div className="terminal terminal-typing">
                      <div className="terminal-header">
                        <div className="terminal-dots">
                          <span className="terminal-dot red" />
                          <span className="terminal-dot yellow" />
                          <span className="terminal-dot green" />
                        </div>
                        <span className="terminal-title">Personal repo</span>
                        <button
                          className="terminal-copy-btn"
                          onClick={() =>
                            handleCopyCmd(
                              'git config user.name "Harsh Prajapati" && git config user.email "personal@example.com"'
                            )
                          }
                        >
                          Copy
                        </button>
                      </div>
                      <pre className="terminal-body">
                        <span
                          className="type-line block"
                          style={
                            { "--delay": "0.1s" } as React.CSSProperties
                          }
                        >
                          <span className="prompt">&gt;</span> git config
                          user.name &quot;Harsh Prajapati&quot;
                        </span>
                        {"\n"}
                        <span
                          className="type-line block"
                          style={
                            { "--delay": "0.5s" } as React.CSSProperties
                          }
                        >
                          <span className="prompt">&gt;</span> git config
                          user.email personal@example.com
                        </span>
                        {"\n"}
                        <span className="cursor-blink" />
                      </pre>
                    </div>
                    <div className="terminal terminal-typing">
                      <div className="terminal-header">
                        <div className="terminal-dots">
                          <span className="terminal-dot red" />
                          <span className="terminal-dot yellow" />
                          <span className="terminal-dot green" />
                        </div>
                        <span className="terminal-title">Work repo</span>
                        <button
                          className="terminal-copy-btn"
                          onClick={() =>
                            handleCopyCmd(
                              'git config user.name "Harsh Prajapati" && git config user.email "harsh@company.com"'
                            )
                          }
                        >
                          Copy
                        </button>
                      </div>
                      <pre className="terminal-body">
                        <span
                          className="type-line block"
                          style={
                            { "--delay": "0.1s" } as React.CSSProperties
                          }
                        >
                          <span className="prompt">&gt;</span> git config
                          user.name &quot;Harsh Prajapati&quot;
                        </span>
                        {"\n"}
                        <span
                          className="type-line block"
                          style={
                            { "--delay": "0.5s" } as React.CSSProperties
                          }
                        >
                          <span className="prompt">&gt;</span> git config
                          user.email harsh@company.com
                        </span>
                        {"\n"}
                        <span className="cursor-blink" />
                      </pre>
                    </div>
                  </div>
                  <p
                    className="text-muted"
                    style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}
                  >
                    Confirm with{" "}
                    <code className="code-inline">git config user.name</code> and{" "}
                    <code className="code-inline">git config user.email</code>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROGRESS SUMMARY */}
        <div className="summary-bar">
          <div className="container">
            <div className="summary-inner">
              <div>
                <p className="summary-count">
                  <span>{completedCount}</span> / 10 steps completed
                </p>
                <div className="summary-track" style={{ marginTop: "0.5rem" }}>
                  <div className="summary-fill" id="progressBar" />
                </div>
              </div>
              <button
                className="btn-ghost"
                onClick={handleResetProgress}
                style={{ fontSize: "0.72rem" }}
              >
                Reset progress
              </button>
            </div>
          </div>
        </div>

        <hr className="rule-thick" />

        {/* DIRECTORY STRUCTURE */}
        <section id="structure" className="section">
          <div className="container">
            <p className="section-label">Organization</p>
            <h2 style={{ marginBottom: "0.5rem" }}>Layout that scales</h2>
            <p
              className="text-muted max-w-prose"
              style={{ marginBottom: "2.5rem", fontSize: "1.05rem" }}
            >
              Keep personal and work projects in separate top-level folders.
              This pairs naturally with Git&apos;s{" "}
              <code className="code-inline">includeIf</code> feature that
              auto-detects which identity to use based on the directory path.
            </p>
            <div className="grid-2" style={{ alignItems: "start" }}>
              <div className="terminal">
                <div className="terminal-header">
                  <div className="terminal-dots">
                    <span className="terminal-dot red" />
                    <span className="terminal-dot yellow" />
                    <span className="terminal-dot green" />
                  </div>
                  <span className="terminal-title">Projects</span>
                </div>
                <pre className="terminal-body structure-tree">
                  <span className="dir">Projects/</span>
                  {"\n├── "}<span className="dir">Personal/</span>
                  {"\n│   ├── "}<span className="file">Portfolio</span>
                  {"\n│   ├── "}<span className="file">SchoolFlow</span>
                  {"\n│   └── "}<span className="file">AI-Agent</span>
                  {"\n│\n└── "}<span className="dir">Work/</span>
                  {"\n    ├── "}<span className="file">Company-App</span>
                  {"\n    └── "}<span className="file">Internal-Tools</span>
                </pre>
              </div>

              <div>
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.75rem",
                  }}
                >
                  Why this helps
                </h3>
                <ul className="list-check">
                  <li>
                    Personal and work projects never mix in the same parent
                    folder
                  </li>
                  <li>
                    <code className="code-inline">includeIf</code> can auto-set
                    your Git identity based on folder path
                  </li>
                  <li>
                    Easy to back up: one command per top-level folder
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <hr className="rule-thick" />

        {/* INCLUDEIF */}
        <section id="config" className="section texture-dotgrid">
          <div className="container">
            <p className="section-label">Automation</p>
            <h2 style={{ marginBottom: "0.5rem" }}>
              Automate identity with{" "}
              <code
                className="code-inline"
                style={{ fontFamily: "inherit", fontSize: "0.9em" }}
              >
                includeIf
              </code>
            </h2>
            <p
              className="text-muted max-w-prose"
              style={{ marginBottom: "2.5rem", fontSize: "1.05rem" }}
            >
              Git&apos;s{" "}
              <code
                className="code-inline"
                data-tip="Conditionally load a config file based on repository path"
              >
                includeIf
              </code>{" "}
              loads a different config file when the repository path matches a
              pattern. Set it once and never think about{" "}
              <code className="code-inline">git config user.email</code> again.
            </p>
            <div className="grid-2" style={{ gap: "2rem" }}>
              <div>
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.75rem",
                    fontSize: "0.9rem",
                  }}
                >
                  ~/.gitconfig
                </h3>
                <div className="terminal">
                  <div className="terminal-header">
                    <div className="terminal-dots">
                      <span className="terminal-dot red" />
                      <span className="terminal-dot yellow" />
                      <span className="terminal-dot green" />
                    </div>
                    <span className="terminal-title">Global config</span>
                    <button
                      className="terminal-copy-btn"
                      onClick={() =>
                        handleCopyCmd(
                          "[user]\n    name = Harsh Prajapati\n    email = personal@example.com\n\n[includeIf \"gitdir:~/Work/\"]\n    path = ~/.gitconfig-work"
                        )
                      }
                    >
                      Copy config
                    </button>
                  </div>
                  <pre className="terminal-body">
                    <span className="output">
{`[user]
    name = Harsh Prajapati
    email = personal@example.com

[includeIf "gitdir:~/Work/"]
    path = ~/.gitconfig-work`}
                    </span>
                  </pre>
                </div>
              </div>
              <div>
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.75rem",
                    fontSize: "0.9rem",
                  }}
                >
                  ~/.gitconfig-work
                </h3>
                <div className="terminal">
                  <div className="terminal-header">
                    <div className="terminal-dots">
                      <span className="terminal-dot red" />
                      <span className="terminal-dot yellow" />
                      <span className="terminal-dot green" />
                    </div>
                    <span className="terminal-title">Work override</span>
                    <button
                      className="terminal-copy-btn"
                      onClick={() =>
                        handleCopyCmd(
                          "[user]\n    name = Harsh Prajapati\n    email = harsh@company.com"
                        )
                      }
                    >
                      Copy config
                    </button>
                  </div>
                  <pre className="terminal-body">
                    <span className="output">
{`[user]
    name = Harsh Prajapati
    email = harsh@company.com`}
                    </span>
                  </pre>
                </div>
              </div>
            </div>
            <p
              className="text-muted"
              style={{
                fontSize: "0.92rem",
                marginTop: "2rem",
                maxWidth: "55ch",
              }}
            >
              Any repository under{" "}
              <code className="code-inline">~/Work/</code> automatically uses
              the work identity. Everything else defaults to personal. This
              eliminates{" "}
              <code className="code-inline">git config user.name</code> in every
              new repo.
            </p>
          </div>
        </section>

        <hr className="rule-thick" />

        {/* TROUBLESHOOTING */}
        <section id="troubleshooting" className="section texture-dotgrid">
          <div className="container">
            <p className="section-label">Troubleshooting</p>
            <h2 style={{ marginBottom: "0.5rem" }}>Common issues</h2>
            <p
              className="text-muted max-w-prose"
              style={{ marginBottom: "2.5rem", fontSize: "1.05rem" }}
            >
              SSH and Git configuration problems follow predictable patterns.
              Here is how to diagnose and fix the most common ones.
            </p>

            <div className="grid-2" style={{ gap: "1.25rem" }}>
              <div className="card">
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.5rem",
                    fontSize: "0.9rem",
                  }}
                >
                  Permission denied (publickey)
                </h3>
                <p
                  className="text-muted"
                  style={{ fontSize: "0.85rem", marginBottom: "0.75rem" }}
                >
                  SSH tried the wrong key or no key at all. This usually means
                  the alias in{" "}
                  <code className="code-inline">~/.ssh/config</code> is pointing
                  to a file that does not exist, or{" "}
                  <code className="code-inline">IdentitiesOnly</code> is missing.
                </p>
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">Fix</summary>
                  <div className="why-content">
                    Verify the key exists with{" "}
                    <code className="code-inline">ls ~/.ssh/</code>. Confirm your
                    config has{" "}
                    <code className="code-inline">IdentitiesOnly yes</code> and
                    the correct{" "}
                    <code className="code-inline">IdentityFile</code> path. Run{" "}
                    <code className="code-inline">
                      ssh -T git@github-personal -v
                    </code>{" "}
                    to see exactly which key SSH is offering.
                  </div>
                </details>
              </div>

              <div className="card">
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.5rem",
                    fontSize: "0.9rem",
                  }}
                >
                  Pushing with the wrong account
                </h3>
                <p
                  className="text-muted"
                  style={{ fontSize: "0.85rem", marginBottom: "0.75rem" }}
                >
                  The commit author email is wrong. Git uses the globally
                  configured email unless a per-repo override is set. Personal
                  repos end up attributed to your work email (or vice versa).
                </p>
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">Fix</summary>
                  <div className="why-content">
                    Inside the repo, run{" "}
                    <code className="code-inline">git config user.email</code> to
                    check the current value. Override it with the correct email
                    using{" "}
                    <code className="code-inline">
                      git config user.email &quot;you@example.com&quot;
                    </code>
                    . Use{" "}
                    <code className="code-inline">includeIf</code> (see the
                    section above) to automate this based on directory path.
                  </div>
                </details>
              </div>

              <div className="card">
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.5rem",
                    fontSize: "0.9rem",
                  }}
                >
                  SSH agent forgets keys after reboot
                </h3>
                <p
                  className="text-muted"
                  style={{ fontSize: "0.85rem", marginBottom: "0.75rem" }}
                >
                  The SSH agent service is not set to start automatically. On
                  Windows, the agent runs as a service that must be configured
                  for automatic startup.
                </p>
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">Fix</summary>
                  <div className="why-content">
                    Run PowerShell as Administrator:{" "}
                    <code className="code-inline">
                      Set-Service -Name ssh-agent -StartupType Automatic
                    </code>{" "}
                    and{" "}
                    <code className="code-inline">
                      Start-Service -Name ssh-agent
                    </code>
                    . After this, the agent starts on every boot. You only need
                    admin rights once.
                  </div>
                </details>
              </div>

              <div className="card">
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.5rem",
                    fontSize: "0.9rem",
                  }}
                >
                  SSH is trying every key before succeeding
                </h3>
                <p
                  className="text-muted"
                  style={{ fontSize: "0.85rem", marginBottom: "0.75rem" }}
                >
                  Without{" "}
                  <code className="code-inline">IdentitiesOnly yes</code>, SSH
                  offers every key loaded in the agent. GitHub rejects the wrong
                  key, SSH tries the next one, and eventually succeeds &mdash;
                  but the connection is slow and unreliable.
                </p>
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">Fix</summary>
                  <div className="why-content">
                    Add{" "}
                    <code className="code-inline">IdentitiesOnly yes</code> to
                    each host block in{" "}
                    <code className="code-inline">~/.ssh/config</code>. This
                    tells SSH to offer{" "}
                    <em>only</em> the key specified by{" "}
                    <code className="code-inline">IdentityFile</code>, skipping
                    all other loaded keys. The fix is immediate &mdash; no
                    service restart needed.
                  </div>
                </details>
              </div>

              <div className="card">
                <h3
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    marginBottom: "0.5rem",
                    fontSize: "0.9rem",
                  }}
                >
                  <code
                    className="code-inline"
                    style={{ fontFamily: "inherit" }}
                  >
                    includeIf
                  </code>{" "}
                  does not switch identity
                </h3>
                <p
                  className="text-muted"
                  style={{ fontSize: "0.85rem", marginBottom: "0.75rem" }}
                >
                  Git ignores the conditional include because the{" "}
                  <code className="code-inline">gitdir</code> pattern does not
                  match the actual repo path. The path in{" "}
                  <code className="code-inline">includeIf</code> must match the
                  directory <em>on disk</em>, not the remote URL.
                </p>
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">Fix</summary>
                  <div className="why-content">
                    Check the real path with{" "}
                    <code className="code-inline">pwd</code> ( or{" "}
                    <code className="code-inline">Get-Location</code> on
                    PowerShell). Use{" "}
                    <code className="code-inline">gitdir:~/Work/**</code> to
                    match all subdirectories. Git requires the trailing{" "}
                    <code className="code-inline">/**</code> to match nested
                    repos. Run{" "}
                    <code className="code-inline">
                      git config --show-origin user.email
                    </code>{" "}
                    to confirm which config file set the value.
                  </div>
                </details>
              </div>
            </div>
          </div>
        </section>

        <hr className="rule-thick" />

        {/* FAQ */}
        <section id="faq" className="section">
          <div className="container" style={{ maxWidth: "700px" }}>
            <p className="section-label">FAQ</p>
            <h2 style={{ marginBottom: "0.5rem" }}>
              Frequently asked questions
            </h2>
            <p
              className="text-muted"
              style={{ marginBottom: "2.5rem", fontSize: "1.05rem" }}
            >
              Quick answers to the questions that come up most often.
            </p>

            <div className="faq-list">
              <div className="faq-item">
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">
                    <span className="faq-q">
                      Can I use the same SSH key for both accounts?
                    </span>
                  </summary>
                  <div className="why-content">
                    Technically, yes &mdash; GitHub allows the same public key on
                    multiple accounts. But it is not recommended. You lose the
                    ability to distinguish which account is connecting, and GitHub
                    will always identify you as the first account that registered
                    the key. Using separate keys keeps things clean and
                    debuggable.
                  </div>
                </details>
              </div>

              <div className="faq-item">
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">
                    <span className="faq-q">
                      Do I need a separate GitHub account for work?
                    </span>
                  </summary>
                  <div className="why-content">
                    It depends on your employer. Many companies require a managed
                    GitHub account (through GitHub Enterprise or an organization)
                    to enforce access controls and audit trails. If you work for
                    such a company, yes, you need a separate account. Even if not
                    required, separating work and personal code on GitHub is a
                    good practice.
                  </div>
                </details>
              </div>

              <div className="faq-item">
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">
                    <span className="faq-q">
                      What if I already have an existing SSH key?
                    </span>
                  </summary>
                  <div className="why-content">
                    Leave it alone. The existing key is likely associated with
                    one of your accounts already. Just create new named keys for
                    the second account using the{" "}
                    <code className="code-inline">-f</code> flag (step 2 of this
                    guide). Your old key continues to work alongside the new
                    ones.
                  </div>
                </details>
              </div>

              <div className="faq-item">
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">
                    <span className="faq-q">
                      Does this setup work on macOS or Linux?
                    </span>
                  </summary>
                  <div className="why-content">
                    Yes, with minor differences. On macOS and Linux, the SSH
                    config file location is the same (
                    <code className="code-inline">~/.ssh/config</code>), but the
                    SSH agent is managed differently. On macOS, the agent runs via{" "}
                    <code className="code-inline">launchd</code> and keys can be
                    added with{" "}
                    <code className="code-inline">
                      ssh-add --apple-use-keychain
                    </code>
                    . On Linux, the agent is typically started by your desktop
                    environment or manually. The SSH config itself is identical
                    across all three platforms.
                  </div>
                </details>
              </div>

              <div className="faq-item">
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">
                    <span className="faq-q">
                      Can I add more than two accounts?
                    </span>
                  </summary>
                  <div className="why-content">
                    Absolutely. The same pattern scales to any number of accounts.
                    Generate a key for each account, add a host block in your SSH
                    config, and use the corresponding alias in clone URLs. The
                    limiting factor is your ability to keep track of which key
                    belongs to which account &mdash; good naming ( like{" "}
                    <code className="code-inline">github_client</code>) helps.
                  </div>
                </details>
              </div>

              <div className="faq-item">
                <details className="why-details" style={{ marginTop: 0 }}>
                  <summary className="why-summary">
                    <span className="faq-q">
                      What happens when I switch to a new computer?
                    </span>
                  </summary>
                  <div className="why-content">
                    You generate new SSH keys on the new machine and add the new
                    public keys to your GitHub accounts. Revoke the old keys from
                    the old computer in GitHub&apos;s SSH settings. The SSH config
                    file and Git config can be copied over as-is. If you use a
                    dotfiles repository, restoring the setup takes under a minute.
                  </div>
                </details>
              </div>
            </div>
          </div>
        </section>

        <hr className="rule-thick" />

        {/* SUMMARY */}
        <section className="section text-center">
          <div className="container" style={{ maxWidth: "720px" }}>
            <h2 style={{ marginBottom: "0.5rem" }}>You are done</h2>
            <p
              className="text-muted"
              style={{
                fontSize: "1.1rem",
                maxWidth: "55ch",
                margin: "0 auto 2rem",
              }}
            >
              Your machine now handles two GitHub accounts without conflict.
              Personal and work repositories coexist on the same drive, each
              authenticated with the right key and attributed to the right email.
            </p>
            <button className="btn btn-primary" onClick={handleCopyAll}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ marginRight: "2px" }}
              >
                <rect x="9" y="9" width="13" height="13" rx="0" ry="0" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              Copy all commands
            </button>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-inner">
            <p>Multi-Account GitHub SSH Setup</p>
            <p>Built for developers who manage multiple GitHub accounts</p>
          </div>
        </div>
      </footer>

      {/* PROGRESS RAIL */}
      <nav
        className="progress-rail"
        aria-label="Step progress"
        id="progressRail"
      >
        <div className="progress-track" />
        <div className="progress-fill" id="progressFill" />
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
          <a
            key={n}
            href={`#step-${n}`}
            className={`progress-dot${n === 1 ? " active" : ""}`}
            data-step-nav={n}
          >
            {n}
          </a>
        ))}
      </nav>
    </>
  );
}
