<?php
namespace App\Http\Resources;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
class TicketResource extends JsonResource {
    public function toArray(Request $request): array {
        return [
            'id'=>$this->id,'number'=>$this->number,'type'=>$this->type,
            'short_description'=>$this->short_description,'description'=>$this->description,
            'category'=>$this->category,'subcategory'=>$this->subcategory,
            'impact'=>(int)$this->impact,'urgency'=>(int)$this->urgency,'priority'=>(int)$this->priority,
            'state'=>$this->state,'channel'=>$this->channel,
            'caller'=>$this->caller?['id'=>$this->caller->id,'name'=>$this->caller->name,'email'=>$this->caller->email]:null,
            'assigned_to'=>$this->assignee?['id'=>$this->assignee->id,'name'=>$this->assignee->name,'email'=>$this->assignee->email]:null,
            'assignment_group'=>$this->assignmentGroup?['id'=>$this->assignmentGroup->id,'name'=>$this->assignmentGroup->name]:null,
            'sla'=>[
                'response_due_at'=>$this->sla_response_due_at?->toIso8601String(),
                'resolution_due_at'=>$this->sla_resolution_due_at?->toIso8601String(),
                'response_breached'=>(bool)$this->response_breached,
                'resolution_breached'=>(bool)$this->resolution_breached,
                'paused'=>(bool)$this->sla_paused,
                'state'=>$this->slaState(),
                'response_state'=>$this->responseSlaState(),
                'resolution_state'=>$this->resolutionSlaState(),
                'first_response_at'=>$this->first_response_at?->toIso8601String(),
            ],
            'resolved_at'=>$this->resolved_at?->toIso8601String(),
            'closed_at'=>$this->closed_at?->toIso8601String(),
            'created_at'=>$this->created_at?->toIso8601String(),
            'updated_at'=>$this->updated_at?->toIso8601String(),
            'activity_count'=>(int)($this->activities_count ?? $this->activities()->count()),
        ];
    }
}
