$(document).ready(function() {
    let events = JSON.parse(localStorage.getItem('calendarEvents')) || [];
    let currentDate = new Date();
    let selectedDate = new Date();
    let currentView = 'month';
    let currentEventId = null;
    
    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
    
    function saveEvents() {
        localStorage.setItem('calendarEvents', JSON.stringify(events));
    }
    
    function generateCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        
        $('#currentMonth').text(`${monthNames[month]} ${year}`);
        
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDay = firstDay.getDay();
        
        const calendarGrid = $('#calendarGrid');
        calendarGrid.empty();
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        for (let i = 0; i < startingDay; i++) {
            const prevMonthDay = new Date(year, month, -startingDay + i + 1);
            const dayElement = createDayElement(prevMonthDay, true);
            calendarGrid.append(dayElement);
        }
        
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const isToday = date.getTime() === today.getTime();
            const isSelected = date.getTime() === selectedDate.getTime();
            const dayElement = createDayElement(date, false, isToday, isSelected);
            calendarGrid.append(dayElement);
        }
        
        const totalCells = 42;
        const remainingCells = totalCells - (startingDay + daysInMonth);
        
        for (let i = 1; i <= remainingCells; i++) {
            const nextMonthDay = new Date(year, month + 1, i);
            const dayElement = createDayElement(nextMonthDay, true);
            calendarGrid.append(dayElement);
        }
    }
    
    function createDayElement(date, isOtherMonth, isToday = false, isSelected = false) {
        const dayElement = $('<div class="calendar-day">');
        
        if (isOtherMonth) dayElement.addClass('other-month');
        if (isToday) dayElement.addClass('today');
        if (isSelected) dayElement.addClass('selected');
        
        const dayNumber = $('<div class="day-number">').text(date.getDate());
        dayElement.append(dayNumber);
        
        const dayEvents = getEventsForDate(date);
        dayEvents.forEach(event => {
            const eventElement = $('<div class="calendar-event">')
                .attr('data-event-id', event.id)
                .html(`<span class="event-time">${formatTime(event.startTime)}</span> ${event.title}`)
                .on('click', function(e) {
                    e.stopPropagation();
                    showEventDetails(event.id);
                });
            dayElement.append(eventElement);
        });
        
        dayElement.on('click', function() {
            selectedDate = new Date(date);
            if (currentView === 'day') {
                showDayView();
            } else {
                generateCalendar();
            }
        });
        
        return dayElement;
    }
    
    function getEventsForDate(date) {
        const dateString = formatDate(date);
        return events.filter(event => event.date === dateString)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    
    function formatDate(date) {
        return date.toISOString().split('T')[0];
    }
    
    function formatTime(time) {
        if (!time) return '';
        return time.substring(0, 5);
    }
    
    function showEventDetails(eventId) {
        const event = events.find(e => e.id === eventId);
        if (!event) return;
        
        currentEventId = eventId;
        
        $('#modalEventTitle').text(event.title);
        $('#modalEventDate').text(formatDisplayDate(event.date));
        $('#modalEventTime').text(event.startTime && event.endTime ? 
            `${formatTime(event.startTime)} - ${formatTime(event.endTime)}` : 'All day');
        $('#modalEventDescription').text(event.description || 'No description');
        
        $('#eventModal').modal('show');
    }
    
    function formatDisplayDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
    }
    
    function showDayView() {
        $('#calendarView').addClass('d-none');
        $('#dayViewContainer').removeClass('d-none');
        
        const dateString = formatDate(selectedDate);
        $('#selectedDayTitle').text(formatDisplayDate(dateString));
        
        const dayEvents = getEventsForDate(selectedDate);
        const dayEventsContainer = $('#dayEvents');
        dayEventsContainer.empty();
        
        if (dayEvents.length === 0) {
            dayEventsContainer.html('<div class="empty-events"><i>📅</i><p>No events scheduled</p></div>');
            return;
        }
        
        dayEvents.forEach(event => {
            const eventElement = $('<div class="event-item">')
                .attr('data-event-id', event.id)
                .html(`
                    <div class="event-time">${event.startTime && event.endTime ? 
                        `${formatTime(event.startTime)} - ${formatTime(event.endTime)}` : 'All day'}</div>
                    <div class="event-title">${event.title}</div>
                    ${event.description ? `<div class="event-desc">${event.description}</div>` : ''}
                `)
                .on('click', function() {
                    showEventDetails(event.id);
                });
            dayEventsContainer.append(eventElement);
        });
    }
    
    function showMonthView() {
        $('#dayViewContainer').addClass('d-none');
        $('#calendarView').removeClass('d-none');
        generateCalendar();
    }
    
    function navigateMonth(direction) {
        currentDate.setMonth(currentDate.getMonth() + direction);
        generateCalendar();
    }
    
    function goToToday() {
        currentDate = new Date();
        selectedDate = new Date();
        if (currentView === 'month') {
            generateCalendar();
        } else {
            showDayView();
        }
        $('#datePicker').val(formatDate(currentDate));
    }
    
    function addEvent(eventData) {
        const newEvent = {
            id: Date.now(),
            title: eventData.title,
            date: eventData.date,
            startTime: eventData.startTime,
            endTime: eventData.endTime,
            description: eventData.description,
            createdAt: new Date().toISOString()
        };
        
        events.push(newEvent);
        saveEvents();
        
        if (currentView === 'month') {
            generateCalendar();
        } else {
            showDayView();
        }
    }
    
    function deleteEvent(eventId) {
        events = events.filter(event => event.id !== eventId);
        saveEvents();
        $('#eventModal').modal('hide');
        
        if (currentView === 'month') {
            generateCalendar();
        } else {
            showDayView();
        }
    }
    
    $('#eventForm').on('submit', function(e) {
        e.preventDefault();
        
        const eventData = {
            title: $('#eventTitle').val().trim(),
            date: $('#eventDate').val(),
            startTime: $('#eventStartTime').val(),
            endTime: $('#eventEndTime').val(),
            description: $('#eventDescription').val().trim()
        };
        
        if (!eventData.title) {
            alert('Please enter an event title');
            return;
        }
        
        addEvent(eventData);
        this.reset();
        $('#eventDate').val(formatDate(new Date()));
    });
    
    $('#prevMonth').on('click', function() {
        navigateMonth(-1);
    });
    
    $('#nextMonth').on('click', function() {
        navigateMonth(1);
    });
    
    $('#today').on('click', goToToday);
    
    $('#monthView').on('click', function() {
        currentView = 'month';
        $('#monthView').addClass('active');
        $('#dayView').removeClass('active');
        showMonthView();
    });
    
    $('#dayView').on('click', function() {
        currentView = 'day';
        $('#dayView').addClass('active');
        $('#monthView').removeClass('active');
        showDayView();
    });
    
    $('#datePicker').on('change', function() {
        const selectedDateValue = new Date($(this).val());
        if (selectedDateValue instanceof Date && !isNaN(selectedDateValue)) {
            currentDate = new Date(selectedDateValue);
            selectedDate = new Date(selectedDateValue);
            if (currentView === 'month') {
                generateCalendar();
            } else {
                showDayView();
            }
        }
    });
    
    $('#deleteEvent').on('click', function() {
        if (currentEventId) {
            if (confirm('Are you sure you want to delete this event?')) {
                deleteEvent(currentEventId);
            }
        }
    });
    
    $('#eventDate').val(formatDate(new Date()));
    generateCalendar();
});