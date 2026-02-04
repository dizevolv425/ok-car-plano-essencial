import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Sparkles,
    Send,
    Bot,
    User,
    ChevronLeft,
    ChevronRight,
    Lightbulb,
    AlertTriangle,
    Info,
    Loader2,
    X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { VehicleData } from "@/components/VehicleCard";
import {
    ChatMessage,
    AISuggestion,
    sendChatMessage,
    generateInitialSuggestions
} from "@/lib/api/vehicle-chat";
import ReactMarkdown from "react-markdown";

interface AISidebarProps {
    vehicles: VehicleData[];
    isOpen: boolean;
    onToggle: () => void;
    className?: string;
}

export function AISidebar({ vehicles, isOpen, onToggle, className }: AISidebarProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Update suggestions when vehicles change
    useEffect(() => {
        setSuggestions(generateInitialSuggestions(vehicles));
    }, [vehicles]);

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    // Focus input when opened
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 200);
        }
    }, [isOpen]);

    const handleSend = async (content?: string) => {
        const messageContent = content || inputValue.trim();
        if (!messageContent) return;

        const userMessage: ChatMessage = {
            id: `user-${Date.now()}`,
            role: "user",
            content: messageContent,
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInputValue("");
        setIsLoading(true);

        try {
            const response = await sendChatMessage(messageContent, vehicles, messages);

            const assistantMessage: ChatMessage = {
                id: `assistant-${Date.now()}`,
                role: "assistant",
                content: response.response,
                timestamp: new Date(),
            };

            setMessages((prev) => [...prev, assistantMessage]);

            if (response.suggestions?.length) {
                setSuggestions(response.suggestions);
            }
        } catch (error) {
            console.error("Chat error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const getSuggestionIcon = (type: AISuggestion["type"]) => {
        switch (type) {
            case "warning":
                return <AlertTriangle className="w-4 h-4 text-destructive" />;
            case "tip":
                return <Lightbulb className="w-4 h-4 text-yellow-400" />;
            default:
                return <Info className="w-4 h-4 text-purple-400" />;
        }
    };

    return (
        <>
            {/* Toggle Button (when closed) */}
            <AnimatePresence>
                {!isOpen && (
                    <motion.button
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={onToggle}
                        className={cn(
                            "fixed right-0 top-1/2 -translate-y-1/2 z-40",
                            "flex items-center gap-2 px-3 py-4",
                            "bg-gradient-to-r from-purple-600 to-pink-600",
                            "text-white rounded-l-xl shadow-lg",
                            "hover:from-purple-500 hover:to-pink-500 transition-all"
                        )}
                    >
                        <ChevronLeft className="w-5 h-5" />
                        <div className="flex flex-col items-start">
                            <Sparkles className="w-5 h-5" />
                            <span className="text-xs font-medium mt-1 writing-mode-vertical">IA</span>
                        </div>
                    </motion.button>
                )}
            </AnimatePresence>

            {/* Sidebar Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 360, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className={cn(
                            "h-full border-l border-border/50 bg-card/95 backdrop-blur-xl",
                            "flex flex-col overflow-hidden",
                            className
                        )}
                    >
                        {/* Header */}
                        <div className="p-4 border-b border-border/50 shrink-0">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                                        <Sparkles className="w-5 h-5 text-purple-400" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-sm">AutoConsultor IA</h3>
                                        <p className="text-xs text-muted-foreground">
                                            {vehicles.length} veículo(s) encontrado(s)
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={onToggle}
                                    className="h-8 w-8"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        {/* Messages */}
                        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                            {messages.length === 0 ? (
                                <div className="space-y-4">
                                    {/* Welcome */}
                                    <div className="text-center py-4">
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ type: "spring", bounce: 0.5 }}
                                            className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center"
                                        >
                                            <Bot className="w-8 h-8 text-purple-400" />
                                        </motion.div>
                                        <p className="text-sm text-muted-foreground">
                                            Olá! Posso te ajudar a encontrar o carro ideal.
                                            Pergunte sobre os veículos encontrados!
                                        </p>
                                    </div>

                                    {/* Suggestions */}
                                    <div className="space-y-2">
                                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                            Sugestões
                                        </p>
                                        {suggestions.slice(0, 4).map((suggestion, idx) => (
                                            <motion.button
                                                key={idx}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: idx * 0.1 }}
                                                onClick={() => handleSend(suggestion.description)}
                                                className={cn(
                                                    "w-full p-3 rounded-xl border text-left",
                                                    "bg-muted/30 border-border/50",
                                                    "hover:bg-purple-500/10 hover:border-purple-500/30",
                                                    "transition-all duration-200"
                                                )}
                                            >
                                                <div className="flex items-start gap-2">
                                                    {getSuggestionIcon(suggestion.type)}
                                                    <div>
                                                        <p className="font-medium text-sm">{suggestion.title}</p>
                                                        <p className="text-xs text-muted-foreground mt-0.5">
                                                            {suggestion.description}
                                                        </p>
                                                    </div>
                                                </div>
                                            </motion.button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {messages.map((message, idx) => (
                                        <motion.div
                                            key={message.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className={cn(
                                                "flex gap-2",
                                                message.role === "user" ? "justify-end" : "justify-start"
                                            )}
                                        >
                                            {message.role === "assistant" && (
                                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center shrink-0">
                                                    <Bot className="w-4 h-4 text-purple-400" />
                                                </div>
                                            )}
                                            <div
                                                className={cn(
                                                    "max-w-[85%] rounded-2xl p-3",
                                                    message.role === "user"
                                                        ? "bg-gradient-to-br from-purple-600 to-pink-600 text-white"
                                                        : "bg-muted/50"
                                                )}
                                            >
                                                {message.role === "assistant" ? (
                                                    <div className="prose prose-sm dark:prose-invert max-w-none">
                                                        <ReactMarkdown>{message.content}</ReactMarkdown>
                                                    </div>
                                                ) : (
                                                    <p className="text-sm">{message.content}</p>
                                                )}
                                            </div>
                                            {message.role === "user" && (
                                                <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center shrink-0">
                                                    <User className="w-4 h-4 text-white" />
                                                </div>
                                            )}
                                        </motion.div>
                                    ))}

                                    {isLoading && (
                                        <div className="flex gap-2 justify-start">
                                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center shrink-0">
                                                <Bot className="w-4 h-4 text-purple-400" />
                                            </div>
                                            <div className="bg-muted/50 rounded-2xl p-3">
                                                <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </ScrollArea>

                        {/* Quick suggestions after messages */}
                        {messages.length > 0 && suggestions.length > 0 && !isLoading && (
                            <div className="px-4 py-2 border-t border-border/50">
                                <div className="flex gap-2 overflow-x-auto pb-1">
                                    {suggestions.slice(0, 2).map((s, idx) => (
                                        <Button
                                            key={idx}
                                            variant="outline"
                                            size="sm"
                                            className="shrink-0 text-xs border-purple-500/30 hover:bg-purple-500/10"
                                            onClick={() => handleSend(s.description)}
                                        >
                                            {s.title}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Input */}
                        <div className="p-4 border-t border-border/50 shrink-0">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSend();
                                }}
                                className="flex gap-2"
                            >
                                <div className="flex-1 relative">
                                    <input
                                        ref={inputRef}
                                        value={inputValue}
                                        onChange={(e) => setInputValue(e.target.value)}
                                        placeholder="Pergunte sobre os veículos..."
                                        disabled={isLoading}
                                        className={cn(
                                            "w-full px-4 py-2.5 rounded-xl",
                                            "bg-muted/50 border border-border/50",
                                            "text-sm placeholder:text-muted-foreground",
                                            "focus:outline-none focus:border-purple-500/50",
                                            "transition-colors"
                                        )}
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    size="icon"
                                    disabled={isLoading || !inputValue.trim()}
                                    className="h-10 w-10 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
                                >
                                    <Send className="w-4 h-4" />
                                </Button>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
