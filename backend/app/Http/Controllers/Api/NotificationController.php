<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class NotificationController extends Controller {
    public function index(Request $request): JsonResponse {
        $rows = AppNotification::with('ticket:id,number')
            ->where('user_id', $request->user()->id)->latest('id')->limit(30)->get();
        return response()->json([
            'data' => $rows->map(fn ($n) => [
                'id'=>$n->id,'type'=>$n->type,'title'=>$n->title,'body'=>$n->body,
                'ticket_id'=>$n->ticket_id,'ticket_number'=>$n->ticket?->number,
                'read'=> $n->read_at !== null,'created_at'=>$n->created_at?->toIso8601String(),
            ]),
            'unread' => AppNotification::where('user_id',$request->user()->id)->whereNull('read_at')->count(),
        ]);
    }
    public function read(Request $request, AppNotification $notification): JsonResponse {
        abort_unless($notification->user_id === $request->user()->id, 403);
        $notification->update(['read_at'=>now()]);
        return response()->json(['ok'=>true]);
    }
    public function readAll(Request $request): JsonResponse {
        AppNotification::where('user_id',$request->user()->id)->whereNull('read_at')->update(['read_at'=>now()]);
        return response()->json(['ok'=>true]);
    }
}
