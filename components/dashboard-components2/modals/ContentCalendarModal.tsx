"use client";

import { useState } from "react";
import BaseModal from "./BaseModal";
import { ChevronLeft, ChevronRight, Plus, Clock, X } from "lucide-react";
import { ContentPipeline } from "@/app/(auth)/dashboard2/types";
import { ChevronDown } from "lucide-react";

interface CalendarEvent {
  time: string;
  title: string;
  channels: string;
  type: "content" | "campaign";
  description?: string;
}

interface ContentCalendarModalProps {
  data: ContentPipeline[];
  onClose: () => void;
}

const ContentCalendarModal = ({ data, onClose }: ContentCalendarModalProps) => {
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    title: "",
    time: "",
    channels: "",
    type: "content" as "content" | "campaign",
    description: "",
  });

  const monthNames = ["January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"];

  const viewButtons = [
    { id: "month", label: "Month" },
    { id: "week", label: "Week" },
    { id: "day", label: "Day" },
  ];

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  // Convert ContentPipeline data to events by date
  const [events, setEvents] = useState<Record<string, CalendarEvent[]>>(() => {
    const eventMap: Record<string, CalendarEvent[]> = {};
    data.forEach(item => {
      if (item.scheduledFor && item.status === 'scheduled') {
        const itemDate = new Date(item.scheduledFor);
        const dateStr = `${itemDate.getFullYear()}-${String(itemDate.getMonth() + 1).padStart(2, '0')}-${String(itemDate.getDate()).padStart(2, '0')}`;
        
        if (!eventMap[dateStr]) {
          eventMap[dateStr] = [];
        }
        
        eventMap[dateStr].push({
          time: itemDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
          title: item.title,
          channels: item.channel || 'Discord',
          type: item.type === 'event' ? 'campaign' : 'content',
          description: `Scheduled ${item.type}`
        });
      }
    });
    return eventMap;
  });

  const navigateMonth = (direction: "prev" | "next") => {
    if (direction === "prev") {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(currentYear - 1);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(currentYear + 1);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  const goToToday = () => {
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());
  };

  const handleScheduleNew = (date?: string) => {
    setSelectedDate(date || todayStr);
    setScheduleForm({
      title: "",
      time: "",
      channels: "",
      type: "content",
      description: "",
    });
    setShowScheduleDialog(true);
  };

  const handleSaveSchedule = () => {
    if (!scheduleForm.title || !scheduleForm.time || !scheduleForm.channels) {
      alert("Please fill in all required fields");
      return;
    }

    const targetDate = selectedDate || todayStr;
    const newEvent: CalendarEvent = {
      title: scheduleForm.title,
      time: scheduleForm.time,
      channels: scheduleForm.channels,
      type: scheduleForm.type,
      description: scheduleForm.description,
    };

    setEvents(prev => ({
      ...prev,
      [targetDate]: [...(prev[targetDate] || []), newEvent]
    }));

    console.log("Content scheduled successfully!");
    setShowScheduleDialog(false);
  };

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setShowEventDialog(true);
  };

  // Generate calendar days
  const generateCalendarDays = () => {
    const days = [];
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();
    
    for (let i = 0; i < firstDay; i++) {
      const prevDate = prevMonthDays - firstDay + i + 1;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      days.push({ 
        date: prevDate, 
        isCurrentMonth: false, 
        fullDate: `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(prevDate).padStart(2, '0')}` 
      });
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
      const fullDate = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({ 
        date: i, 
        isCurrentMonth: true, 
        fullDate,
        isToday: fullDate === todayStr
      });
    }
    
    return days;
  };

  // Get current week days
  const getCurrentWeekDays = () => {
    const curr = new Date(currentYear, currentMonth, 6);
    const first = curr.getDate() - curr.getDay();
    const weekDays = [];
    
    for (let i = 0; i < 7; i++) {
      const day = new Date(currentYear, currentMonth, first + i);
      const fullDate = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      weekDays.push({
        date: day.getDate(),
        fullDate,
        isToday: fullDate === todayStr,
        dayName: daysOfWeek[day.getDay()]
      });
    }
    return weekDays;
  };

  // Get hours for day view
  const getHoursArray = () => {
    const hours = [];
    for (let i = 0; i < 24; i++) {
      hours.push(`${i.toString().padStart(2, '0')}:00`);
    }
    return hours;
  };

  const calendarDays = generateCalendarDays();
  const weekDays = getCurrentWeekDays();
  const hours = getHoursArray();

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

        <button 
          onClick={() => handleScheduleNew()}
          className="group flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent/80 text-foreground rounded-xl text-sm font-medium transition-all border border-border hover:border-gvio/40"
        >
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
          Schedule New
        </button>
      </div>

      {/* Month View */}
      {view === "month" && (
        <>
          <div className="flex items-center justify-between mb-5">
            <button 
              onClick={() => navigateMonth("prev")}
              className="p-2.5 hover:bg-accent rounded-xl transition-all border border-transparent hover:border-border"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <h3 className="text-2xl font-bold">{monthNames[currentMonth]} {currentYear}</h3>
              <button
                onClick={goToToday}
                className="px-3 py-1.5 text-xs font-medium bg-accent hover:bg-accent/80 rounded-lg transition-all border border-border"
              >
                Today
              </button>
            </div>
            <button 
              onClick={() => navigateMonth("next")}
              className="p-2.5 hover:bg-accent rounded-xl transition-all border border-transparent hover:border-border"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="border border-border rounded-xl overflow-hidden mb-6">
            <div className="grid grid-cols-7 bg-accent/30">
              {daysOfWeek.map((day) => (
                <div key={day} className="p-3 text-center text-sm font-bold text-foreground/80 border-r border-border last:border-r-0">
                  {day}
                </div>
              ))}
            </div>
            
            <div className="grid grid-cols-7">
              {calendarDays.map((day, idx) => {
                const dayEvents = events[day.fullDate] || [];
                const hasMoreEvents = dayEvents.length > 3;
                const displayEvents = dayEvents.slice(0, 3);
                
                return (
                  <div
                    key={idx}
                    onClick={() => day.isCurrentMonth && handleScheduleNew(day.fullDate)}
                    className={`
                      relative p-3 min-h-[110px] border-r border-b border-border last:border-r-0
                      ${!day.isCurrentMonth ? "bg-accent/10" : "bg-card"}
                      ${day.isToday ? "bg-gvio/5 ring-2 ring-inset ring-gvio/30" : ""}
                      hover:bg-accent/20 transition-all cursor-pointer group
                    `}
                  >
                    <div className={`text-sm font-semibold mb-2 ${day.isToday ? "text-gvio" : day.isCurrentMonth ? "text-foreground" : "text-muted-foreground"}`}>
                      {day.date}
                    </div>
                    
                    <div className="space-y-1.5">
                      {displayEvents.map((event, eventIdx) => (
                        <div
                          key={eventIdx}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEventClick(event);
                          }}
                          className={`
                            text-[11px] p-1.5 rounded-lg border cursor-pointer hover:translate-x-1 transition-all
                            ${event.type === "content"
                              ? "bg-ggray/40 border-ggray hover:bg-ggray/50"
                              : "bg-gvio/10 border-gvio/50 hover:bg-gvio/20"
                            }
                          `}
                          title={`${event.time} - ${event.title} (${event.channels})`}
                        >
                          <div className="font-bold truncate">{event.time}</div>
                          <div className="truncate text-muted-foreground">{event.title}</div>
                        </div>
                      ))}
                      
                      {hasMoreEvents && (
                        <div className="text-[11px]  font-bold pl-1">
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>

                    {day.isCurrentMonth && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleScheduleNew(day.fullDate);
                        }}
                        className="absolute top-2 right-2 p-1 bg-accent rounded-lg opacity-0 group-hover:opacity-100 transition-opacity border border-border"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Week View */}
      {view === "week" && (
        <>
          <div className="flex items-center justify-between mb-5">
            <button onClick={() => navigateMonth("prev")} className="p-2.5 hover:bg-accent rounded-xl transition-all">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-semibold">Week of {monthNames[currentMonth]} {weekDays[0]?.date} - {weekDays[6]?.date}, {currentYear}</h3>
            <button onClick={() => navigateMonth("next")} className="p-2.5 hover:bg-accent rounded-xl transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 mb-6">
            {weekDays.map((day) => {
              const dayEvents = events[day.fullDate] || [];
              return (
                <div key={day.fullDate} className={`border border-border rounded-lg p-3 min-h-[300px] ${day.isToday ? "ring-2 ring-gblue" : ""}`}>
                  <div className="text-center mb-3">
                    <div className="text-xs text-muted-foreground">{day.dayName}</div>
                    <div className={`text-lg font-semibold ${day.isToday ? "text-ggvio" : ""}`}>{day.date}</div>
                  </div>
                  <div className="space-y-2">
                    {dayEvents.map((event, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleEventClick(event)}
                        className={`
                          p-2 rounded cursor-pointer border-l-2 text-xs hover:translate-x-0.5 transition-transform
                          ${event.type === "content"
                            ? "bg-ggray/40 border-l-ggray"
                            : "bg-gvio/10 border-l-gvio"
                          }
                        `}
                      >
                        <div className="font-semibold text-[10px] mb-1">{event.time}</div>
                        <div className="font-medium">{event.title}</div>
                        <div className="text-[10px] text-muted-foreground mt-1">{event.channels}</div>
                      </div>
                    ))}
                    <button
                      onClick={() => handleScheduleNew(day.fullDate)}
                      className="w-full py-2 border border-dashed border-border hover:border-gvio hover:bg-gblue/5 rounded text-xs text-muted-foreground hover:text-gblue transition-colors"
                    >
                      + Add Event
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Day View */}
      {view === "day" && (
        <>
          <div className="flex items-center justify-between mb-5">
            <button onClick={() => navigateMonth("prev")} className="p-2.5 hover:bg-accent rounded-xl transition-all">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-semibold">{monthNames[currentMonth]} 6, {currentYear}</h3>
            <button onClick={() => navigateMonth("next")} className="p-2.5 hover:bg-accent rounded-xl transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="max-h-[400px] overflow-y-auto mb-6">
            {hours.map((hour) => {
              const dayEvents = events[todayStr] || [];
              const hourEvents = dayEvents.filter(e => e.time.startsWith(hour.split(':')[0]));
              
              return (
                <div key={hour} className="flex gap-4 border-b border-border/50 min-h-[60px] hover:bg-accent/20 transition-colors">
                  <div className="w-20 text-xs text-muted-foreground pt-2 flex-shrink-0">{hour}</div>
                  <div className="flex-1 py-2">
                    {hourEvents.length > 0 ? (
                      <div className="space-y-2">
                        {hourEvents.map((event, idx) => (
                          <div
                            key={idx}
                            onClick={() => handleEventClick(event)}
                            className={`
                              p-3 rounded cursor-pointer border-l-4 hover:scale-[1.02] transition-transform
                              ${event.type === "content"
                                ? "bg-ggray/40 border-l-ggray"
                                : "bg-gvio/10 border-l-gvio"
                              }
                            `}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <Clock className="w-3 h-3" />
                              <span className="font-semibold text-sm">{event.time}</span>
                            </div>
                            <div className="font-medium">{event.title}</div>
                            <div className="text-xs text-muted-foreground mt-1">{event.channels}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <button
                        onClick={() => handleScheduleNew(todayStr)}
                        className="w-full h-full min-h-[40px] border border-dashed border-transparent hover:border-border hover:bg-accent/30 rounded text-xs text-muted-foreground transition-colors"
                      >
                        + Schedule for {hour}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Legend */}
      <div className="flex items-center gap-6 pt-5 border-t border-border/50">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-ggreen/10 border border-ggreen" />
          <span className="text-sm font-medium">Scheduled Content</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-gvio/10 border border-gvio" />
          <span className="text-sm font-medium">Campaign</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-gblue/5 ring-2 ring-inset ring-gblue/30" />
          <span className="text-sm font-medium">Today</span>
        </div>
      </div>

      {/* Schedule Dialog */}
      {showScheduleDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowScheduleDialog(false)}>
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Schedule New Content</h3>
              <button onClick={() => setShowScheduleDialog(false)} className="p-1 hover:bg-accent rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Title *</label>
                <input
                  value={scheduleForm.title}
                  onChange={(e) => setScheduleForm({...scheduleForm, title: e.target.value})}
                  placeholder="e.g., Weekly Community Update"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gblue"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Time *</label>
                <input
                  type="time"
                  value={scheduleForm.time}
                  onChange={(e) => setScheduleForm({...scheduleForm, time: e.target.value})}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gblue"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Channels *</label>
                <input
                  value={scheduleForm.channels}
                  onChange={(e) => setScheduleForm({...scheduleForm, channels: e.target.value})}
                  placeholder="e.g., Discord, Telegram"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gblue"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Type</label>
                <select
                  value={scheduleForm.type}
                  onChange={(e) => setScheduleForm({...scheduleForm, type: e.target.value as "content" | "campaign"})}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gblue"
                >
                  <option value="content">Content</option>
                  <option value="campaign">Campaign</option>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Description</label>
                <textarea
                  value={scheduleForm.description}
                  onChange={(e) => setScheduleForm({...scheduleForm, description: e.target.value})}
                  placeholder="Add details about this content..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gblue"
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={() => setShowScheduleDialog(false)} className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-accent transition-colors">
                  Cancel
                </button>
                <button onClick={handleSaveSchedule} className="px-4 py-2 bg-gblue text-white rounded-lg text-sm hover:bg-gblue/80 transition-colors">
                  Schedule Content
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Event Details Dialog */}
      {showEventDialog && selectedEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowEventDialog(false)}>
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Event Details</h3>
              <button onClick={() => setShowEventDialog(false)} className="p-1 hover:bg-accent rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground">Title</label>
                <div className="text-lg font-semibold mt-1">{selectedEvent.title}</div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Time</label>
                <div className="flex items-center gap-2 mt-1">
                  <Clock className="w-4 h-4" />
                  <span>{selectedEvent.time}</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Channels</label>
                <div className="mt-1">{selectedEvent.channels}</div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Type</label>
                <div className="mt-1">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${selectedEvent.type === "content" ? "bg-ggreen/20 text-ggreen" : "bg-gvio/20 text-gvio"}`}>
                    {selectedEvent.type.toUpperCase()}
                  </span>
                </div>
              </div>
              {selectedEvent.description && (
                <div>
                  <label className="text-xs text-muted-foreground">Description</label>
                  <div className="mt-1 text-sm">{selectedEvent.description}</div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button onClick={() => setShowEventDialog(false)} className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-accent transition-colors">
                  Close
                </button>
                <button className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-accent transition-colors">
                  Edit
                </button>
                <button className="px-4 py-2 bg-gred text-white rounded-lg text-sm hover:bg-gred/80 transition-colors">
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </BaseModal>
  );
};

export default ContentCalendarModal;