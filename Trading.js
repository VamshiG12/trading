import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, Target, CalendarDays, Bot, LineChart, ShieldAlert } from "lucide-react";

const todayStr = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
});

function safeNumber(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}

function buildPlan(goalAmount, years, monthlyContribution) {
    const months = Math.max(1, years * 12);
    const startCapital = 50000;
    const totalAdded = monthlyContribution * months;
    const gap = Math.max(0, goalAmount - startCapital - totalAdded);
    const roughMonthlyGrowthNeeded = goalAmount > 0
        ? (((goalAmount / Math.max(1, startCapital + totalAdded / 2)) ** (1 / months)) - 1) * 100
        : 0;

    return {
        months,
        totalAdded,
        roughMonthlyGrowthNeeded: Math.max(0, roughMonthlyGrowthNeeded),
        message:
            roughMonthlyGrowthNeeded > 12
                ? "This target is very aggressive. Focus on consistency, capital protection, and adding monthly savings."
                : "This target is challenging but more realistic if you protect capital and stay disciplined.",
        gap,
    };
}

function generateHighlights(profile, longTerm, daily) {
    const maxLoss = safeNumber(daily.maxLoss);
    const maxTrades = safeNumber(daily.maxTrades);
    const risk = safeNumber(longTerm.maxRisk);

    return [
        maxLoss <= 0
            ? "Set a daily max loss before trading. No limit usually leads to emotional decisions."
            : `Your maximum loss today is ₹${maxLoss}. Stop when you hit it.`,
        maxTrades <= 2
            ? "Good. Fewer trades usually means better discipline."
            : "High trade count can lead to overtrading. Consider reducing today’s trade limit.",
        risk <= 1
            ? "Your per-trade risk is conservative. That supports long-term survival."
            : "Your risk per trade is above 1%. Consider lowering it for better protection.",
        daily.focus
            ? `Today's main focus is ${daily.focus.toLowerCase()}. Review that before every entry.`
            : "Pick one focus for today: patience, discipline, or risk control.",
        daily.goal
            ? `Your daily goal is: ${daily.goal}`
            : "Define one clear daily goal before trading.",
        profile.style
            ? `You trade as a ${profile.style.toLowerCase()} trader. Your rules should match that style.`
            : "Choose a trading style so your plan stays consistent.",
        "No trade without entry, stop-loss, and reason written down.",
        "After two bad decisions in a row, pause and reassess.",
        "Protecting capital is more important than chasing one big day.",
        "If the setup is unclear, doing nothing is also a win.",
    ];
}

function simpleAiReply(message, context) {
    const text = message.toLowerCase().trim();
    const risk = safeNumber(context.longTerm.maxRisk, 1);
    const maxLoss = safeNumber(context.daily.maxLoss, 0);
    const style = context.profile.style || "trader";

    const canned = [
        {
            keys: ["hello", "hi", "hey"],
            reply: `Hey ${context.profile.name || "trader"}. Before you trade, bring the plan — not the drama.`
        },
        {
            keys: ["risk", "how much risk", "safe"],
            reply: `Keep risk small. A simple rule is ${risk || 1}% or less per trade, and stop trading if you hit your daily loss limit of ₹${maxLoss || 0}.`
        },
        {
            keys: ["stop loss", "sl"],
            reply: "No stop-loss, no trade. That is not a strategy — that is a donation box."
        },
        {
            keys: ["revenge", "angry", "lost", "fomo"],
            reply: "That sounds emotional. Step away for 10 minutes, reduce size, and only return if the setup still makes sense."
        },
        {
            keys: ["how many trades", "max trades", "trade count"],
            reply: `Stick to your daily limit of ${context.daily.maxTrades || "a small number of"} trades. More trades does not mean more edge.`
        },
        {
            keys: ["goal", "target"],
            reply: `Today's goal is ${context.daily.goal || "not set yet"}. Your job is to follow the process, not force profits.`
        },
        {
            keys: ["long term", "1 crore", "crore"],
            reply: "Big goals are built by small consistent decisions. Protect capital, add savings, and avoid oversized risk."
        },
        {
            keys: ["news", "market news", "highlight"],
            reply: "Use the daily highlights as context only. News should support your plan, not replace it."
        },
    ];

    for (const item of canned) {
        if (item.keys.some((key) => text.includes(key))) return item.reply;
    }

    if (!text) {
        return "Ask me something simple like: Should I trade after two losses? or What is my risk rule today?";
    }

    return `My simple answer: if this trade does not match your ${style.toLowerCase()} plan, has no stop-loss, or feels emotional, skip it. Clear setup first, money second.`;
}

export default function TradingDisciplineOS() {
    const [step, setStep] = useState(1);
    const [profile, setProfile] = useState({
        name: "",
        email: "",
        capital: "50000",
        style: "Intraday",
    });
    const [longTerm, setLongTerm] = useState({
        goalAmount: "10000000",
        years: "5",
        monthlyContribution: "10000",
        maxRisk: "1",
    });
    const [daily, setDaily] = useState({
        goal: "Take only high-quality setups",
        maxLoss: "500",
        maxTrades: "2",
        focus: "Discipline",
    });
    const [chatInput, setChatInput] = useState("");
    const [chat, setChat] = useState([
        {
            role: "ai",
            text: "Welcome. I’m your trading buddy. I’ll keep you disciplined, slightly entertained, and away from nonsense trades.",
        },
    ]);

    const plan = useMemo(
        () =>
            buildPlan(
                safeNumber(longTerm.goalAmount),
                safeNumber(longTerm.years),
                safeNumber(longTerm.monthlyContribution)
            ),
        [longTerm]
    );

    const highlights = useMemo(
        () => generateHighlights(profile, longTerm, daily),
        [profile, longTerm, daily]
    );

    const progress = (step / 5) * 100;

    const sendMessage = () => {
        const trimmed = chatInput.trim();
        const userMessage = { role: "user", text: trimmed };
        const aiMessage = {
            role: "ai",
            text: simpleAiReply(trimmed, { profile, longTerm, daily }),
        };
        setChat((prev) => [...prev, userMessage, aiMessage]);
        setChatInput("");
    };

    const stepTitle = [
        "",
        "Sign In",
        "Long-Term Goals",
        "Daily Goals",
        "AI Trading Buddy",
        "Daily Highlights",
    ][step];

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="mx-auto max-w-6xl space-y-6">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                    <Card className="rounded-3xl shadow-sm border-slate-200">
                        <CardContent className="p-6 md:p-8">
                            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                <div>
                                    <div className="text-sm text-slate-500">Trader Daily Operating System</div>
                                    <h1 className="text-3xl font-bold tracking-tight">Start your day before the market starts you.</h1>
                                    <p className="mt-2 text-slate-600">{todayStr} • Step {step} of 5: {stepTitle}</p>
                                </div>
                                <div className="min-w-[220px] space-y-2">
                                    <div className="flex items-center justify-between text-sm text-slate-600">
                                        <span>Progress</span>
                                        <span>{Math.round(progress)}%</span>
                                    </div>
                                    <Progress value={progress} className="h-3" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
                        {step === 1 && (
                            <Card className="rounded-3xl shadow-sm">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5" /> Sign in to your trading day</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <Input placeholder="Your name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                                    <Input placeholder="Email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                                    <Input placeholder="Starting capital" value={profile.capital} onChange={(e) => setProfile({ ...profile, capital: e.target.value })} />
                                    <Input placeholder="Trading style: Intraday / Swing" value={profile.style} onChange={(e) => setProfile({ ...profile, style: e.target.value })} />
                                    <div className="rounded-2xl bg-slate-100 p-4 text-slate-700">
                                        This app is built to slow you down, protect your capital, and keep your process consistent.
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {step === 2 && (
                            <Card className="rounded-3xl shadow-sm">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><Target className="h-5 w-5" /> Set long-term goals</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <Input placeholder="Goal amount" value={longTerm.goalAmount} onChange={(e) => setLongTerm({ ...longTerm, goalAmount: e.target.value })} />
                                    <Input placeholder="Years to goal" value={longTerm.years} onChange={(e) => setLongTerm({ ...longTerm, years: e.target.value })} />
                                    <Input placeholder="Monthly contribution" value={longTerm.monthlyContribution} onChange={(e) => setLongTerm({ ...longTerm, monthlyContribution: e.target.value })} />
                                    <Input placeholder="Max risk per trade (%)" value={longTerm.maxRisk} onChange={(e) => setLongTerm({ ...longTerm, maxRisk: e.target.value })} />

                                    <div className="rounded-2xl border border-slate-200 p-4">
                                        <div className="text-sm text-slate-500">AI breakdown</div>
                                        <div className="mt-2 text-lg font-semibold">{plan.message}</div>
                                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                            <div className="rounded-2xl bg-slate-100 p-3">
                                                <div className="text-xs text-slate-500">Timeline</div>
                                                <div className="font-semibold">{plan.months} months</div>
                                            </div>
                                            <div className="rounded-2xl bg-slate-100 p-3">
                                                <div className="text-xs text-slate-500">Capital added</div>
                                                <div className="font-semibold">₹{plan.totalAdded.toLocaleString()}</div>
                                            </div>
                                            <div className="rounded-2xl bg-slate-100 p-3">
                                                <div className="text-xs text-slate-500">Rough monthly growth needed</div>
                                                <div className="font-semibold">{plan.roughMonthlyGrowthNeeded.toFixed(2)}%</div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {step === 3 && (
                            <Card className="rounded-3xl shadow-sm">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><CalendarDays className="h-5 w-5" /> Set today’s rules</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <Input placeholder="Today's goal" value={daily.goal} onChange={(e) => setDaily({ ...daily, goal: e.target.value })} />
                                    <Input placeholder="Maximum loss today" value={daily.maxLoss} onChange={(e) => setDaily({ ...daily, maxLoss: e.target.value })} />
                                    <Input placeholder="Maximum trades today" value={daily.maxTrades} onChange={(e) => setDaily({ ...daily, maxTrades: e.target.value })} />
                                    <Input placeholder="Focus: Discipline / Patience / Risk Control" value={daily.focus} onChange={(e) => setDaily({ ...daily, focus: e.target.value })} />
                                    <div className="rounded-2xl bg-amber-50 p-4 text-amber-900">
                                        <div className="flex items-center gap-2 font-medium"><ShieldAlert className="h-4 w-4" /> Daily rule</div>
                                        <p className="mt-2 text-sm">Stop for the day if you hit your loss limit or take two emotional trades. Survival first.</p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {step === 4 && (
                            <Card className="rounded-3xl shadow-sm">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><Bot className="h-5 w-5" /> AI trading buddy</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="h-[380px] space-y-3 overflow-y-auto rounded-2xl bg-slate-100 p-4">
                                        {chat.map((message, index) => (
                                            <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                                                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${message.role === "user" ? "bg-slate-900 text-white" : "bg-white text-slate-800"}`}>
                                                    {message.text}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex gap-2">
                                        <Input
                                            placeholder="Ask something simple: Should I trade after two losses?"
                                            value={chatInput}
                                            onChange={(e) => setChatInput(e.target.value)}
                                            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                                        />
                                        <Button onClick={sendMessage}>Send</Button>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            "What is my risk rule today?",
                                            "Should I trade after two losses?",
                                            "I feel FOMO",
                                            "Do I need a stop-loss?",
                                        ].map((prompt) => (
                                            <Badge key={prompt} className="cursor-pointer rounded-full px-3 py-2 text-xs" onClick={() => setChatInput(prompt)}>
                                                {prompt}
                                            </Badge>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {step === 5 && (
                            <Card className="rounded-3xl shadow-sm">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><LineChart className="h-5 w-5" /> Your daily highlights</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid gap-3">
                                        {highlights.map((item, index) => (
                                            <div key={index} className="rounded-2xl border border-slate-200 p-4">
                                                <div className="flex items-start gap-3">
                                                    {index < 3 ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-green-600" /> : <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" />}
                                                    <p className="text-sm text-slate-700">{item}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        <div className="mt-4 flex items-center justify-between">
                            <Button variant="outline" onClick={() => setStep((s) => Math.max(1, s - 1))}>Back</Button>
                            <Button onClick={() => setStep((s) => Math.min(5, s + 1))}>{step === 5 ? "Review again" : "Continue"}</Button>
                        </div>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
                        <div className="space-y-6">
                            <Card className="rounded-3xl shadow-sm">
                                <CardHeader>
                                    <CardTitle>Today at a glance</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4 text-sm text-slate-700">
                                    <div className="flex items-center justify-between rounded-2xl bg-slate-100 p-3">
                                        <span>Name</span>
                                        <span className="font-medium">{profile.name || "Not set"}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-2xl bg-slate-100 p-3">
                                        <span>Trading style</span>
                                        <span className="font-medium">{profile.style || "Not set"}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-2xl bg-slate-100 p-3">
                                        <span>Today's focus</span>
                                        <span className="font-medium">{daily.focus || "Not set"}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-2xl bg-slate-100 p-3">
                                        <span>Max trades</span>
                                        <span className="font-medium">{daily.maxTrades || "Not set"}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-2xl bg-slate-100 p-3">
                                        <span>Daily max loss</span>
                                        <span className="font-medium">₹{daily.maxLoss || "0"}</span>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="rounded-3xl shadow-sm">
                                <CardHeader>
                                    <CardTitle>Non-negotiable rules</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm text-slate-700">
                                    <div className="rounded-2xl bg-green-50 p-3">Only take trades with a clear entry, stop-loss, and reason.</div>
                                    <div className="rounded-2xl bg-green-50 p-3">Risk small. Large losses destroy consistency.</div>
                                    <div className="rounded-2xl bg-green-50 p-3">No revenge trading, no FOMO trades, no random entries.</div>
                                    <div className="rounded-2xl bg-green-50 p-3">No trading system is risk-free. This app promotes lower-risk behavior, not guaranteed profits.</div>
                                </CardContent>
                            </Card>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
