<?php
use App\Models\BusinessCalendar;
use App\Models\SlaDefinition;
use App\Models\Ticket;
use App\Models\User;
use App\Services\SlaEngine;
use Carbon\Carbon;

function makeCalendar(): BusinessCalendar {
    $calendar = BusinessCalendar::create(['name' => 'Standard', 'working_days' => [1,2,3,4,5],
        'start_time' => '09:00:00', 'end_time' => '17:00:00', 'timezone' => 'Africa/Casablanca', 'is_default' => true]);
    $calendar->holidays()->create(['name' => 'Holiday Monday', 'date' => '2026-01-05']); // a Monday
    return $calendar->load('holidays');
}

it('adds business minutes within one working day', function () {
    $engine = app(SlaEngine::class);
    // Friday 2026-01-02 10:00 + 120 business minutes = Friday 12:00.
    $due = $engine->addBusinessMinutes(Carbon::parse('2026-01-02 10:00', 'Africa/Casablanca'), 120, makeCalendar());
    expect($due->setTimezone('Africa/Casablanca')->format('Y-m-d H:i'))->toBe('2026-01-02 12:00');
});

it('skips weekends and holidays', function () {
    $engine = app(SlaEngine::class);
    // Friday 2026-01-02 16:00 + 120 business minutes: 60 left Friday,
    // Sat/Sun skipped, Mon 2026-01-05 is a holiday, so Tue 10:00.
    $due = $engine->addBusinessMinutes(Carbon::parse('2026-01-02 16:00', 'Africa/Casablanca'), 120, makeCalendar());
    expect($due->setTimezone('Africa/Casablanca')->format('Y-m-d H:i'))->toBe('2026-01-06 10:00');
});

it('starts counting at opening time when created out of hours', function () {
    $engine = app(SlaEngine::class);
    // Saturday 2026-01-03 22:00 + 60 business minutes; Mon is a holiday -> Tue 10:00.
    $due = $engine->addBusinessMinutes(Carbon::parse('2026-01-03 22:00', 'Africa/Casablanca'), 60, makeCalendar());
    expect($due->setTimezone('Africa/Casablanca')->format('Y-m-d H:i'))->toBe('2026-01-06 10:00');
});

it('pauses on hold and pushes deadlines out on resume', function () {
    $calendar = makeCalendar();
    SlaDefinition::create(['type' => 'incident', 'priority' => 3, 'response_minutes' => 240,
        'resolution_minutes' => 1440, 'pause_on_hold' => true, 'business_calendar_id' => $calendar->id]);
    $ticket = Ticket::factory()->create(['type' => 'incident', 'priority' => 3, 'state' => 'in_progress']);
    $engine = app(SlaEngine::class);
    $engine->attachSlas($ticket);
    $ticket->save();
    $originalDue = $ticket->sla_resolution_due_at->copy();

    $engine->pause($ticket);
    $ticket->pause_started_at = now()->subHours(2);
    $ticket->save();
    expect($ticket->fresh()->sla_paused)->toBeTrue()->and($ticket->fresh()->slaState())->toBe('paused');

    $engine->resume($ticket);
    $ticket->save();
    expect($ticket->fresh()->sla_paused)->toBeFalse()
        ->and($ticket->fresh()->paused_seconds)->toBeGreaterThanOrEqual(7190)
        ->and($ticket->fresh()->sla_resolution_due_at->greaterThan($originalDue))->toBeTrue();
});

it('flags breaches and near-breach', function () {
    $engine = app(SlaEngine::class);
    $breached = Ticket::factory()->create(['state' => 'in_progress',
        'sla_response_due_at' => now()->subHour(), 'sla_resolution_due_at' => now()->subHour()]);
    expect($engine->recalculate($breached))->toBeTrue()
        ->and($breached->fresh()->response_breached)->toBeTrue()
        ->and($breached->fresh()->resolution_breached)->toBeTrue()
        ->and($breached->fresh()->slaState())->toBe('breached');

    $near = Ticket::factory()->create(['state' => 'in_progress']);
    $near->created_at = now()->subHours(8);
    $near->sla_resolution_due_at = now()->addHours(2); // 80% elapsed
    $near->saveQuietly();
    expect($near->fresh()->slaState())->toBe('near_breach');
});

it('sla:recalculate escalates a breached ticket only once', function () {
    $agent = User::factory()->agent()->create();
    $ticket = Ticket::factory()->create(['state' => 'in_progress', 'priority' => 3, 'assigned_to_id' => $agent->id,
        'sla_response_due_at' => now()->subHour(), 'sla_resolution_due_at' => now()->subHour()]);
    $this->artisan('sla:recalculate')->assertSuccessful();
    expect($ticket->fresh()->priority)->toBe(2)->and($ticket->fresh()->escalated_at)->not->toBeNull();
    $this->artisan('sla:recalculate')->assertSuccessful();
    expect($ticket->fresh()->priority)->toBe(2); // no second bump
});
