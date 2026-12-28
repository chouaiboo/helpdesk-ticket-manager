<?php
namespace App\Http\Resources;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
class KbArticleResource extends JsonResource {
    public function toArray(Request $request): array {
        return ['id'=>$this->id,'title'=>$this->title,'body'=>$this->body,'category'=>$this->category,'state'=>$this->state,
            'author'=>$this->author?['id'=>$this->author->id,'name'=>$this->author->name,'email'=>$this->author->email]:null,
            'views'=>(int)$this->views,'helpful_count'=>(int)$this->helpful_count,
            'comments'=>$this->whenLoaded('comments',fn()=> $this->comments->map(fn($c)=>['id'=>$c->id,'body'=>$c->body,
                'user'=>$c->user?['id'=>$c->user->id,'name'=>$c->user->name]:null,'created_at'=>$c->created_at?->toIso8601String()])),
            'created_at'=>$this->created_at?->toIso8601String(),'updated_at'=>$this->updated_at?->toIso8601String()];
    }
}
