<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreKbArticleRequest;
use App\Http\Requests\UpdateKbArticleRequest;
use App\Http\Resources\KbArticleResource;
use App\Models\KbArticle;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class KbArticleController extends Controller {
    public function index(Request $request) {
        $user=$request->user();
        $query=KbArticle::with('author')->latest();
        if (!$user->isAgentOrAbove()) $query->where('state','published');
        if ($request->filled('search')) { $s='%'.$request->search.'%'; $query->where(fn($q)=>$q->where('title','like',$s)->orWhere('body','like',$s)); }
        if ($request->filled('category')) $query->where('category',$request->category);
        if ($request->filled('state') && $user->isAgentOrAbove()) $query->where('state',$request->state);
        return KbArticleResource::collection($query->paginate(min((int)$request->input('per_page',25),100)));
    }
    public function store(StoreKbArticleRequest $request): JsonResponse {
        $this->authorize('create',KbArticle::class);
        $data=$request->validated(); $data['state'] ??= 'draft'; $data['author_id']=$request->user()->id;
        $article=KbArticle::create($data);
        return response()->json(['data'=>new KbArticleResource($article->load('author'))],201);
    }
    public function show(Request $request, KbArticle $article): JsonResponse {
        $this->authorize('view',$article);
        if ($article->author_id!==$request->user()->id) $article->increment('views');
        return response()->json(['data'=>new KbArticleResource($article->load(['author','comments.user']))]);
    }
    public function update(UpdateKbArticleRequest $request, KbArticle $article): JsonResponse {
        $this->authorize('update',$article);
        $article->update($request->validated());
        return response()->json(['data'=>new KbArticleResource($article->load('author'))]);
    }
    public function destroy(KbArticle $article): JsonResponse {
        $this->authorize('delete',$article);
        $article->delete();
        return response()->json(['message'=>'Article deleted.']);
    }
    public function comments(Request $request, KbArticle $article): JsonResponse {
        $this->authorize('view',$article);
        return response()->json(['data'=>$article->comments()->with('user')->latest()->get()->map(fn($c)=>[
            'id'=>$c->id,'body'=>$c->body,
            'user'=>$c->user?['id'=>$c->user->id,'name'=>$c->user->name]:null,
            'created_at'=>$c->created_at?->toIso8601String()])]);
    }
    public function comment(Request $request, KbArticle $article): JsonResponse {
        $this->authorize('view',$article);
        $data=$request->validate(['body'=>['required','string','max:5000']]);
        $comment=$article->comments()->create(['user_id'=>$request->user()->id,'body'=>$data['body']]);
        return response()->json(['data'=>['id'=>$comment->id,'body'=>$comment->body,'user'=>['id'=>$request->user()->id,'name'=>$request->user()->name],'created_at'=>$comment->created_at?->toIso8601String()]],201);
    }
    public function flag(Request $request, KbArticle $article): JsonResponse {
        $this->authorize('view',$article);
        $data=$request->validate(['reason'=>['required','string','max:500']]);
        $flag=$article->flags()->create(['user_id'=>$request->user()->id,'reason'=>$data['reason']]);
        return response()->json(['data'=>['id'=>$flag->id,'reason'=>$flag->reason]],201);
    }
    public function helpful(Request $request, KbArticle $article): JsonResponse {
        $this->authorize('view',$article);
        $article->increment('helpful_count');
        return response()->json(['data'=>['id'=>$article->id,'helpful_count'=>$article->helpful_count]]);
    }
    public function link(Request $request, KbArticle $article): JsonResponse {
        $this->authorize('view',$article);
        $data=$request->validate(['ticket_id'=>['required','exists:tickets,id']]);
        $ticket=Ticket::findOrFail($data['ticket_id']);
        $this->authorize('view',$ticket);
        $article->tickets()->syncWithoutDetaching([$ticket->id]);
        $ticket->activities()->create(['user_id'=>$request->user()->id,'visibility'=>'internal','kind'=>'kb_link',
            'body'=>'Linked knowledge article: '.$article->title]);
        return response()->json(['data'=>['article_id'=>$article->id,'ticket_id'=>$ticket->id,'ticket_number'=>$ticket->number]],201);
    }
}
