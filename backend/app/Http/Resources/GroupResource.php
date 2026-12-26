<?php
namespace App\Http\Resources;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
class GroupResource extends JsonResource {
    public function toArray(Request $request): array {
        return ['id'=>$this->id,'name'=>$this->name,'description'=>$this->description,'is_active'=>(bool)$this->is_active,
            'members'=>UserResource::collection($this->whenLoaded('members')),
            'open_tickets'=>$this->when(isset($this->open_tickets),(int)$this->open_tickets)];
    }
}
