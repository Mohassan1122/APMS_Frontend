import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Modal, Button } from 'react-bootstrap';
import { SkeletonCard } from '../components/Skeletons';

const CalendarView = () => {
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const { data: activitiesData, isLoading } = useQuery({
        queryKey: ['activities', 'calendar'],
        queryFn: async () => {
            const res = await api.get('/activities', { params: { per_page: 500 } });
            return res.data;
        }
    });

    const activities = activitiesData?.data || [];

    // Map activities to FullCalendar event format
    const events = activities
        .filter(a => a.start_date && a.end_date)
        .map(a => {
            let color = '#2563EB'; // default ongoing
            switch (a.status) {
                case 'completed': color = '#27ae60'; break;
                case 'pending': color = '#f39c12'; break;
                case 'delayed': color = '#e74c3c'; break;
                default: break;
            }

            // FullCalendar end dates are exclusive, so we add 1 day to the end date to make it inclusive in the UI
            const endDate = new Date(a.end_date);
            endDate.setDate(endDate.getDate() + 1);

            return {
                id: a.id,
                title: a.title,
                start: a.start_date.split('T')[0],
                end: endDate.toISOString().split('T')[0],
                backgroundColor: color,
                borderColor: color,
                extendedProps: {
                    ...a
                }
            };
        });

    const handleEventClick = (clickInfo) => {
        setSelectedEvent(clickInfo.event.extendedProps);
        setShowModal(true);
    };

    if (isLoading) {
        return (
            <div>
                <div className="page-header">
                    <SkeletonCard style={{ height: 60, width: '30%' }} />
                </div>
                <div className="card border-0 shadow-sm p-4">
                    <SkeletonCard style={{ height: 600 }} />
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="page-header mb-4">
                <h1>Calendar View</h1>
                <p className="text-muted mb-0">Schedule of all activities</p>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-body">
                    <FullCalendar
                        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                        initialView="dayGridMonth"
                        headerToolbar={{
                            left: 'prev,next today',
                            center: 'title',
                            right: 'dayGridMonth,timeGridWeek,timeGridDay'
                        }}
                        events={events}
                        eventClick={handleEventClick}
                        height="auto"
                        contentHeight={600}
                    />
                </div>
            </div>

            {/* Event Details Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Activity Details</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedEvent && (
                        <div>
                            <h5>{selectedEvent.title}</h5>
                            <p className="text-muted">{selectedEvent.description}</p>
                            <hr />
                            <p><strong>Status:</strong> <span className={`badge bg-${selectedEvent.status === 'completed' ? 'success' : selectedEvent.status === 'delayed' ? 'danger' : selectedEvent.status === 'pending' ? 'warning text-dark' : 'primary'}`}>{selectedEvent.status}</span></p>
                            <p><strong>Department:</strong> {selectedEvent.department?.name}</p>
                            <p><strong>Responsible:</strong> {selectedEvent.responsible_person || '-'}</p>
                            <p><strong>Start Date:</strong> {selectedEvent.start_date?.split('T')[0]}</p>
                            <p><strong>End Date:</strong> {selectedEvent.end_date?.split('T')[0]}</p>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowModal(false)}>
                        Close
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default CalendarView;
