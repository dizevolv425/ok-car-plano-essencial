import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Sparkles,
    Search,
    Car,
    Scale,
    FileSearch,
    ArrowRight,
    Command,
    Loader2,
    X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate, useLocation } from "react-router-dom";

interface AICommandBarProps {
    isOpen: boolean;
    onClose: () => void;
}

const quickActions = [
    {
        icon: Search,
        label: "Buscar veículos",
        description: "Encontre carros por características",
        path: "/buscar",
        color: "text-blue-400"
    },
    {
        icon: Scale,
        label: "Comparar veículos",
        description: "Compare até 3 veículos lado a lado",
        path: "/comparar",
        color: "text-purple-400"
    },
    {
        icon: FileSearch,
        label: "Consultar placa",
        description: "Histórico e análise por placa",
        path: "/consulta-placa",
        color: "text-emerald-400"
    },
];

const aiSuggestions = [
    "Qual o melhor SUV até R$ 80 mil?",
    "Compare Civic vs Corolla 2022",
    "Carros econômicos para cidade",
    "Primeiro carro para iniciante",
];

export function AICommandBar({ isOpen, onClose }: AICommandBarProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const [query, setQuery] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    // Focus input when opened
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 100);
            setQuery("");
            setSelectedIndex(0);
        }
    }, [isOpen]);

    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;

            switch (e.key) {
                case "Escape":
                    onClose();
                    break;
                case "ArrowDown":
                    e.preventDefault();
                    setSelectedIndex((prev) =>
                        Math.min(prev + 1, quickActions.length + aiSuggestions.length - 1)
                    );
                    break;
                case "ArrowUp":
                    e.preventDefault();
                    setSelectedIndex((prev) => Math.max(prev - 1, 0));
                    break;
                case "Enter":
                    e.preventDefault();
                    handleSelect();
                    break;
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, selectedIndex, query]);

    const handleSelect = useCallback(() => {
        if (query.trim()) {
            // AI search
            navigate(`/buscar?ai=${encodeURIComponent(query)}`);
            onClose();
        } else if (selectedIndex < quickActions.length) {
            // Quick action
            navigate(quickActions[selectedIndex].path);
            onClose();
        } else {
            // AI suggestion
            const suggestionIndex = selectedIndex - quickActions.length;
            const suggestion = aiSuggestions[suggestionIndex];
            navigate(`/buscar?ai=${encodeURIComponent(suggestion)}`);
            onClose();
        }
    }, [selectedIndex, query, navigate, onClose]);

    const handleQuickAction = (path: string) => {
        navigate(path);
        onClose();
    };

    const handleAISuggestion = (suggestion: string) => {
        navigate(`/buscar?ai=${encodeURIComponent(suggestion)}`);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
                        onClick={onClose}
                    />

                    {/* Command Bar */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -20 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className={cn(
                            "fixed top-[20%] left-1/2 -translate-x-1/2 z-[101]",
                            "w-full max-w-xl mx-auto px-4"
                        )}
                    >
                        <div className={cn(
                            "relative overflow-hidden rounded-2xl",
                            "bg-card/95 backdrop-blur-xl",
                            "border border-border/50",
                            "shadow-2xl shadow-purple-500/10"
                        )}>
                            {/* Glow effect */}
                            <div className="absolute -inset-px bg-gradient-to-r from-purple-500/20 via-transparent to-pink-500/20 rounded-2xl pointer-events-none" />

                            {/* Header / Input */}
                            <div className="relative p-4 border-b border-border/50">
                                <div className="flex items-center gap-3">
                                    <motion.div
                                        animate={{ rotate: [0, 360] }}
                                        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                                    >
                                        <Sparkles className="w-5 h-5 text-purple-400" />
                                    </motion.div>

                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder="Pergunte à IA ou busque uma ação..."
                                        className={cn(
                                            "flex-1 bg-transparent text-foreground",
                                            "placeholder:text-muted-foreground/70",
                                            "text-base outline-none"
                                        )}
                                    />

                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <kbd className="hidden sm:inline px-2 py-1 text-xs rounded bg-muted font-mono">
                                            ESC
                                        </kbd>
                                        <button
                                            onClick={onClose}
                                            className="p-1 hover:text-foreground transition-colors"
                                        >
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="relative p-2 max-h-80 overflow-y-auto">
                                {/* Quick Actions */}
                                {!query && (
                                    <div className="mb-4">
                                        <p className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                            Ações Rápidas
                                        </p>
                                        <div className="space-y-1">
                                            {quickActions.map((action, index) => {
                                                const Icon = action.icon;
                                                const isSelected = selectedIndex === index;
                                                return (
                                                    <motion.button
                                                        key={action.path}
                                                        onClick={() => handleQuickAction(action.path)}
                                                        whileHover={{ x: 4 }}
                                                        className={cn(
                                                            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg",
                                                            "text-left transition-colors",
                                                            isSelected
                                                                ? "bg-purple-500/20 text-foreground"
                                                                : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                                                        )}
                                                    >
                                                        <Icon className={cn("w-5 h-5", action.color)} />
                                                        <div className="flex-1">
                                                            <p className="font-medium text-sm">{action.label}</p>
                                                            <p className="text-xs text-muted-foreground">{action.description}</p>
                                                        </div>
                                                        <ArrowRight className="w-4 h-4 opacity-50" />
                                                    </motion.button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* AI Suggestions */}
                                <div>
                                    <p className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                        <Sparkles className="w-3 h-3 inline mr-1.5" />
                                        Pergunte à IA
                                    </p>
                                    <div className="space-y-1">
                                        {aiSuggestions.map((suggestion, index) => {
                                            const actualIndex = quickActions.length + index;
                                            const isSelected = selectedIndex === actualIndex;
                                            return (
                                                <motion.button
                                                    key={suggestion}
                                                    onClick={() => handleAISuggestion(suggestion)}
                                                    whileHover={{ x: 4 }}
                                                    className={cn(
                                                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg",
                                                        "text-left transition-colors",
                                                        isSelected
                                                            ? "bg-purple-500/20 text-foreground"
                                                            : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                                                    )}
                                                >
                                                    <span className="text-purple-400">✦</span>
                                                    <span className="text-sm">{suggestion}</span>
                                                    <ArrowRight className="w-4 h-4 opacity-50 ml-auto" />
                                                </motion.button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="relative px-4 py-3 border-t border-border/50 bg-muted/30">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <div className="flex items-center gap-4">
                                        <span>
                                            <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono">↑</kbd>
                                            <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono ml-1">↓</kbd>
                                            <span className="ml-1.5">navegar</span>
                                        </span>
                                        <span>
                                            <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono">↵</kbd>
                                            <span className="ml-1.5">selecionar</span>
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Command className="w-3 h-3" />
                                        <span>+ K para abrir</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}

// Hook to manage command bar state globally
export function useCommandBar() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);

    return {
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
        toggle: () => setIsOpen((prev) => !prev),
    };
}
