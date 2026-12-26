<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\SystemLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
class AuthController extends Controller {
    public function login(LoginRequest $request): JsonResponse {
        $user=User::where('email',$request->email)->first();
        if (!$user || !Hash::check($request->password,$user->password) || !$user->is_active) {
            throw ValidationException::withMessages(['email'=>['The provided credentials are incorrect.']]);
        }
        $token=$user->createToken('northdesk-api')->plainTextToken;
        SystemLog::record('auth.login', $user->name.' signed in', 'user', $user->id, [], $user->id);
        return response()->json(['token'=>$token,'user'=>['id'=>$user->id,'name'=>$user->name,'email'=>$user->email,'role'=>$user->role]]);
    }
    public function forgotPassword(Request $request): JsonResponse {
        $request->validate(['email'=>['required','email']]);
        // Always answer the same way so accounts cannot be enumerated.
        Password::sendResetLink(['email'=>strtolower(trim($request->email))]);
        SystemLog::record('auth.password_reset_requested', 'Password reset requested for '.strtolower(trim($request->email)), 'user');
        return response()->json(['message'=>'If an account exists for that email, a password reset link has been sent.']);
    }
    public function resetPassword(Request $request): JsonResponse {
        $data=$request->validate(['email'=>['required','email'],'token'=>['required','string'],
            'password'=>['required','string','min:8','confirmed']]);
        $status=Password::reset(
            ['email'=>strtolower(trim($data['email'])),'password'=>$data['password'],'password_confirmation'=>$request->password_confirmation,'token'=>$data['token']],
            function (User $user, string $password) {
                $user->forceFill(['password'=>Hash::make($password),'remember_token'=>Str::random(60)])->save();
                $user->tokens()->delete();
            });
        if ($status!==Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email'=>['This password reset link is invalid or has expired.']]);
        }
        SystemLog::record('auth.password_reset', 'Password reset completed for '.strtolower(trim($data['email'])), 'user');
        return response()->json(['message'=>'Password reset. You can now sign in.']);
    }
    public function me(Request $request): JsonResponse {
        return response()->json(['user'=>new UserResource($request->user()->load('groups'))]);
    }
    public function logout(Request $request): JsonResponse {
        SystemLog::record('auth.logout', $request->user()->name.' signed out', 'user', $request->user()->id);
        $request->user()->currentAccessToken()?->delete();
        return response()->json(['message'=>'Logged out.']);
    }
}
