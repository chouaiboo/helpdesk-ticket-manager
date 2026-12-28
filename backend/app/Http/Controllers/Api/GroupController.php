<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreGroupRequest;
use App\Http\Requests\UpdateGroupRequest;
use App\Http\Resources\GroupResource;
use App\Models\AssignmentGroup;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class GroupController extends Controller {
    public function index() {
        $groups=AssignmentGroup::with('members')->withCount(['tickets as open_tickets'=>fn($q)=>$q->whereIn('state',Ticket::OPEN_STATES)])->orderBy('name')->get();
        return GroupResource::collection($groups);
    }
    public function store(StoreGroupRequest $request): JsonResponse {
        abort_unless($request->user()->isLeadOrAbove(),403);
        $group=AssignmentGroup::create($request->validated());
        return response()->json(['data'=>new GroupResource($group->load('members'))],201);
    }
    public function show(AssignmentGroup $group): JsonResponse {
        return response()->json(['data'=>new GroupResource($group->load('members'))]);
    }
    public function update(UpdateGroupRequest $request, AssignmentGroup $group): JsonResponse {
        abort_unless($request->user()->isLeadOrAbove(),403);
        $group->update($request->validated());
        return response()->json(['data'=>new GroupResource($group->load('members'))]);
    }
    public function destroy(Request $request, AssignmentGroup $group): JsonResponse {
        abort_unless($request->user()->isAdmin(),403);
        $group->delete();
        return response()->json(['message'=>'Group deleted.']);
    }
    public function addMember(Request $request, AssignmentGroup $group): JsonResponse {
        abort_unless($request->user()->isLeadOrAbove(),403);
        $data=$request->validate(['user_id'=>['required','exists:users,id']]);
        $group->members()->syncWithoutDetaching([$data['user_id']]);
        return response()->json(['data'=>new GroupResource($group->load('members'))]);
    }
    public function removeMember(Request $request, AssignmentGroup $group, int $user): JsonResponse {
        abort_unless($request->user()->isLeadOrAbove(),403);
        $group->members()->detach($user);
        return response()->json(['data'=>new GroupResource($group->load('members'))]);
    }
}
