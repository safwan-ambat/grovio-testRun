import { useState } from "react";
import BaseModal from "./BaseModal";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ContentCalendarModalProps {
  onClose: () => void;
}

const ContentCalendarModal = ({ onClose }: ContentCalendarModalProps) => {
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [currentDate] = useState(new Date(2025, 9, 6)); // October 6, 2025

  const viewButtons = [
    { id: "month", label: "Month" },
    { id: "week", label: "Week" },
    { id: "day", label: "Day" },
  ];

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  
  // Sample calendar events
  const events: Record<string, Array<{ time: string; title: string; channels: string; type: "content" | "campaign" }>> = {
    "2025-10-06": [
      { time: "6:00 PM", title: "AMA Session", channels: "Discord", type: "content" },
      { time: "7:30 PM", title: "Community Digest", channels: "Telegram", type: "content" },
    ],
    "2025-10-08": [
      { time: "9:00 AM", title: "Weekly Newsletter", channels: "Discord, Telegram", type: "content" },
      { time: "3:00 PM", title: "Partner Spotlight", channels: "All Channels", type: "campaign" },
    ],
    "2025-10-15": [
      { time: "9:00 AM", title: "Weekly Newsletter", channels: "Discord, Telegram", type: "content" },
      { time: "2:00 PM", title: "Mid-Month Push", channels: "All Channels", type: "campaign" },
    ],
    "2025-10-22": [
      { time: "9:00 AM", title: "Weekly Newsletter", channels: "Discord, Telegram", type: "content" },
      { time: "12:00 PM", title: "Product Update", channels: "All Channels", type: "content" },
      { time: "5:00 PM", title: "Twitter Space", channels: "Twitter", type: "content" },
    ],
    "2025-10-24": [
      { time: "1:00 PM", title: "Weekend Campaign", channels: "All Channels", type: "campaign" },
    ],
    "2025-10-31": [
      { time: "4:00 PM", title: "Halloween Special", channels: "All Channels", type: "campaign" },
    ],
  };

  // Generate calendar days for October 2025
  const generateCalendarDays = () => {
    const days = [];
    const firstDay = new Date(2025, 9, 1).getDay();
    const daysInMonth = new Date(2025, 10, 0).getDate();
    
    // Previous month days
    for (let i = 0; i < firstDay; i++) {
      const prevDate = new Date(2025, 9, 0).getDate() - firstDay + i + 1;
      days.push({ date: prevDate, isCurrentMonth: false, fullDate: `2025-09-${prevDate}` });
    }
    
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ 
        date: i, 
        isCurrentMonth: true, 
        fullDate: `2025-10-${i.toString().padStart(2, '0')}`,
        isToday: i === 6
      });
    }
    
    return days;
  };

  const calendarDays = generateCalendarDays();

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Content Calendar"
      subtitle="Scheduled Posts & Campaigns"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-1 bg-elevated p-1 border border-border rounded-lg">
          {viewButtons.map((btn) => (
            <button
              key={btn.id}
              onClick={() => setView(btn.id as typeof view)}
              className={`
                px-3 py-1.5 rounded text-xs font-medium transition-all
                ${view === btn.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted/50"
                }
              `}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:-translate-y-0.5 transition-all">
          + Schedule New
        </button>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <button className="p-2 hover:bg-hover-bg rounded-lg transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h3 className="text-xl font-semibold">October 2025</h3>
          <button className="p-2 hover:bg-hover-bg rounded-lg transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
          {daysOfWeek.map((day) => (
            <div key={day} className="bg-hover-bg p-3 text-center text-xs font-semibold text-muted-foreground">
              {day}
            </div>
          ))}
          
          {calendarDays.map((day, idx) => {
            const dayEvents = events[day.fullDate] || [];
            const hasMoreEvents = dayEvents.length > 3;
            const displayEvents = dayEvents.slice(0, 3);
            
            return (
              <div
                key={idx}
                className={`
                  bg-card p-2 min-h-[100px] relative
                  ${!day.isCurrentMonth ? "opacity-50 bg-background" : ""}
                  ${day.isToday ? "bg-hover-bg ring-2 ring-primary" : ""}
                  hover:bg-hover-bg transition-colors cursor-pointer
                `}
              >
                <div className={`text-xs mb-1 ${day.isToday ? "font-bold text-primary" : ""}`}>
                  {day.date}
                </div>
                
                <div className="space-y-1">
                  {displayEvents.map((event, eventIdx) => (
                    <div
                      key={eventIdx}
                      className={`
                        text-[10px] p-1 rounded border-l-2 cursor-pointer hover:translate-x-0.5 transition-transform
                        ${event.type === "content"
                          ? "bg-gradient-to-r from-success/20 to-secondary/20 border-l-success"
                          : "bg-gradient-to-r from-warning/20 to-orange-500/20 border-l-warning"
                        }
                      `}
                      title={`${event.time} - ${event.title} (${event.channels})`}
                    >
                      <div className="font-medium truncate">{event.time}</div>
                      <div className="truncate opacity-90">{event.title}</div>
                    </div>
                  ))}
                  
                  {hasMoreEvents && (
                    <div className="text-[10px] text-primary font-medium">
                      +{dayEvents.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-5 pt-5 border-t border-border">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-success/20 to-secondary/20 border-l-2 border-l-success" />
          <span className="text-xs">Scheduled Content</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-warning/20 to-orange-500/20 border-l-2 border-l-warning" />
          <span className="text-xs">Campaign</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border-2 border-primary" />
          <span className="text-xs">Today</span>
        </div>
      </div>
    </BaseModal>
  );
};

export default ContentCalendarModal;
