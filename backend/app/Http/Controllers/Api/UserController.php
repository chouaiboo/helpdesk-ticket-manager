<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
class UserController extends Controller {
    public function index(Request $request) {
        $user=$request->user();
        $query=User::with('groups')->where('is_active',true)->orderBy('name');
        if (!$user->isAdmin()) {
            // Non-admins only see assignable staff (agents/leads) plus themselves.
            $query->where(fn($q)=>$q->whereIn('role',['agent','team_lead'])->orWhere('id',$user->id));
        }
        if ($request->filled('role')) $query->where('role',$request->role);
        if ($request->filled('search')) $query->where(fn($q)=>$q->where('name','like','%'.$request->search.'%')->orWhere('email','like','%'.$request->search.'%'));
        return UserResource::collection($query->paginate(min((int)$request->input('per_page',100),200)));
    }
}
