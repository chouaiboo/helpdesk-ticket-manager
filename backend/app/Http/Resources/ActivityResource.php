<?php
namespace App\Http\Resources;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
class ActivityResource extends JsonResource {
    public function toArray(Request $request): array {
        $author=$this->user?['id'=>$this->user->id,'name'=>$this->user->name,'email'=>$this->user->email,'role'=>$this->user->role]:null;
        return ['id'=>$this->id,'ticket_id'=>$this->ticket_id,'body'=>$this->body,'visibility'=>$this->visibility,'kind'=>$this->kind,
            'author'=>$author,'user'=>$author,
            'created_at'=>$this->created_at?->toIso8601String()];
    }
}
