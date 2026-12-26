<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
class AdminUserController extends Controller {
    public function index(Request $request) {
        $query=User::withTrashed()->with('groups')->orderBy('name');
        if ($request->filled('role')) $query->where('role',$request->role);
        if ($request->filled('search')) $query->where(fn($q)=>$q->where('name','like','%'.$request->search.'%')->orWhere('email','like','%'.$request->search.'%'));
        return UserResource::collection($query->paginate(min((int)$request->input('per_page',50),200)));
    }
    public function store(Request $request): JsonResponse {
        $data=$request->validate(['name'=>['required','string','max:100'],'email'=>['required','email','unique:users,email'],
            'password'=>['required','string','min:8'],'role'=>['required','in:end_user,agent,team_lead,admin'],'is_active'=>['nullable','boolean'],'group_id'=>['nullable','integer','exists:assignment_groups,id']]);
        $groupId=$data['group_id'] ?? null; unset($data['group_id']);
        $user=User::create($data);
        if ($groupId) $user->groups()->sync([$groupId]);
        return response()->json(['data'=>new UserResource($user->load('groups'))],201);
    }
    public function show(User $user): JsonResponse { return response()->json(['data'=>new UserResource($user->load('groups'))]); }
    public function update(Request $request, User $user): JsonResponse {
        $data=$request->validate(['name'=>['sometimes','string','max:100'],
            'email'=>['sometimes','email',Rule::unique('users','email')->ignore($user->id)],
            'password'=>['nullable','string','min:8'],'role'=>['sometimes','in:end_user,agent,team_lead,admin'],'is_active'=>['nullable','boolean'],'group_id'=>['nullable','integer','exists:assignment_groups,id']]);
        if (empty($data['password'])) unset($data['password']);
        $hasGroup=array_key_exists('group_id',$data); $groupId=$data['group_id'] ?? null; unset($data['group_id']);
        $user->update($data);
        if ($hasGroup) $user->groups()->sync($groupId ? [$groupId] : []);
        return response()->json(['data'=>new UserResource($user->load('groups'))]);
    }
    public function destroy(Request $request, User $user): JsonResponse {
        abort_if($user->id===$request->user()->id,422,'You cannot delete your own account.');
        $user->delete();
        return response()->json(['message'=>'User deleted.']);
    }
}
