import { useState } from "react";
import BaseModal from "./BaseModal";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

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
      {/* Header Controls */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-1 bg-accent/30 p-1 border border-border rounded-xl">
          {viewButtons.map((btn) => (
            <button
              key={btn.id}
              onClick={() => setView(btn.id as typeof view)}
              className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-all border border-transparent
                ${view === btn.id
                  ? "bg-card text-foreground !border-border shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                }
              `}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <button className="group flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent/80 text-foreground rounded-xl text-sm font-medium transition-all border border-border hover:border-gblue/40">
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
          Schedule New
        </button>
      </div>

      {/* Calendar Navigation */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-5">
          <button className="p-2.5 hover:bg-accent rounded-xl transition-all border border-transparent hover:border-border">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h3 className="text-2xl font-bold">October 2025</h3>
          <button className="p-2.5 hover:bg-accent rounded-xl transition-all border border-transparent hover:border-border">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="border border-border rounded-xl overflow-hidden">
          {/* Day Headers */}
          <div className="grid grid-cols-7 bg-accent/30">
            {daysOfWeek.map((day) => (
              <div key={day} className="p-3 text-center text-sm font-bold text-foreground/80 border-r border-border last:border-r-0">
                {day}
              </div>
            ))}
          </div>
          
          {/* Calendar Days */}
          <div className="grid grid-cols-7">
            {calendarDays.map((day, idx) => {
              const dayEvents = events[day.fullDate] || [];
              const hasMoreEvents = dayEvents.length > 3;
              const displayEvents = dayEvents.slice(0, 3);
              
              return (
                <div
                  key={idx}
                  className={`
                    relative p-3 min-h-[110px] border-r border-b border-border last:border-r-0
                    ${!day.isCurrentMonth ? "bg-accent/10" : "bg-card"}
                    ${day.isToday ? "bg-gblue/5 ring-2 ring-inset ring-gblue/30" : ""}
                    hover:bg-accent/20 transition-all cursor-pointer group
                  `}
                >
                  <div className={`text-sm font-semibold mb-2 ${day.isToday ? "text-gblue" : day.isCurrentMonth ? "text-foreground" : "text-muted-foreground"}`}>
                    {day.date}
                  </div>
                  
                  <div className="space-y-1.5">
                    {displayEvents.map((event, eventIdx) => (
                      <div
                        key={eventIdx}
                        className={`
                          text-[11px] p-1.5 rounded-lg border-l-[3px] cursor-pointer hover:translate-x-1 transition-all
                          ${event.type === "content"
                            ? "bg-ggreen/10 border-l-ggreen hover:bg-ggreen/20"
                            : "bg-gvio/10 border-l-gvio hover:bg-gvio/20"
                          }
                        `}
                        title={`${event.time} - ${event.title} (${event.channels})`}
                      >
                        <div className="font-bold truncate">{event.time}</div>
                        <div className="truncate text-muted-foreground">{event.title}</div>
                      </div>
                    ))}
                    
                    {hasMoreEvents && (
                      <div className="text-[11px] text-gblue font-bold pl-1">
                        +{dayEvents.length - 3} more
                      </div>
                    )}
                  </div>

                  {/* Hover Add Button */}
                  <button className="absolute top-2 right-2 p-1 bg-accent rounded-lg opacity-0 group-hover:opacity-100 transition-opacity border border-border">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 pt-5 border-t border-border/50">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-ggreen/10 border-l-[3px] border-l-ggreen" />
          <span className="text-sm font-medium">Scheduled Content</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-gvio/10 border-l-[3px] border-l-gvio" />
          <span className="text-sm font-medium">Campaign</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-gblue/5 ring-2 ring-inset ring-gblue/30" />
          <span className="text-sm font-medium">Today</span>
        </div>
      </div>
    </BaseModal>
  );
};

export default ContentCalendarModal;