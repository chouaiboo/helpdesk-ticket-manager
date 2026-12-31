<?php

namespace App\Http\Controllers;

use App\Actions\Tickets\CreateTicket;
use App\Actions\Tickets\TransitionTicket;
use App\Actions\Tickets\UpdateTicket;
use App\Domain\Tickets\TicketStatus;
use App\Http\Requests\ListTicketsRequest;
use App\Http\Requests\StoreTicketRequest;
use App\Http\Requests\TransitionTicketRequest;
use App\Http\Requests\UpdateTicketRequest;
use App\Http\Resources\TicketResource;
use App\Models\Ticket;
use App\Services\TicketQuery;

class TicketController extends Controller
{
    public function index(ListTicketsRequest $request, TicketQuery $query)
    {
        return TicketResource::collection($query->paginate($request->validated()));
    }

    public function store(StoreTicketRequest $request, CreateTicket $action)
    {
        return (new TicketResource($action->execute($request->validated())))
            ->response()->setStatusCode(201);
    }

    public function show(Ticket $ticket): TicketResource
    {
        return new TicketResource($ticket->load('category'));
    }

    public function update(UpdateTicketRequest $request, Ticket $ticket, UpdateTicket $action): TicketResource
    {
        return new TicketResource($action->execute($ticket, $request->validated()));
    }

    public function transition(TransitionTicketRequest $request, Ticket $ticket, TransitionTicket $action): TicketResource
    {
        return new TicketResource($action->execute($ticket, TicketStatus::from($request->validated('status'))));
    }
}
