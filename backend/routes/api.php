<?php
use App\Http\Controllers\Api\Admin\AdminUserController;
use App\Http\Controllers\Api\Admin\BusinessCalendarController;
use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\ConfigController;
use App\Http\Controllers\Api\Admin\EmailTemplateController;
use App\Http\Controllers\Api\Admin\SlaDefinitionController;
use App\Http\Controllers\Api\Admin\SystemLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\GroupController;
use App\Http\Controllers\Api\KbArticleController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\QueueController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SavedFilterController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login',[AuthController::class,'login'])->middleware('throttle:login');
Route::post('/auth/forgot-password',[AuthController::class,'forgotPassword'])->middleware('throttle:password-reset');
Route::post('/auth/reset-password',[AuthController::class,'resetPassword'])->middleware('throttle:password-reset');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me',[AuthController::class,'me']);
    Route::post('/auth/logout',[AuthController::class,'logout']);

    Route::get('/tickets',[TicketController::class,'index']);
    Route::get('/me/recent-tickets',[TicketController::class,'recent']);
    Route::get('/notifications',[NotificationController::class,'index']);
    Route::post('/notifications/read-all',[NotificationController::class,'readAll']);
    Route::post('/notifications/{notification}/read',[NotificationController::class,'read']);
    Route::post('/tickets',[TicketController::class,'store']);
    Route::get('/tickets/{ticket}',[TicketController::class,'show']);
    Route::patch('/tickets/{ticket}',[TicketController::class,'update']);
    Route::delete('/tickets/{ticket}',[TicketController::class,'destroy']);
    Route::post('/tickets/{ticket}/transition',[TicketController::class,'transition']);
    Route::post('/tickets/{ticket}/assign',[TicketController::class,'assign']);
    Route::get('/tickets/{ticket}/activity',[TicketController::class,'activity']);
    Route::post('/tickets/{ticket}/activity',[TicketController::class,'storeActivity']);
    Route::get('/tickets/{ticket}/attachments',[TicketController::class,'attachments']);
    Route::post('/tickets/{ticket}/attachments',[TicketController::class,'storeAttachment']);
    Route::get('/tickets/{ticket}/audit',[TicketController::class,'audit']);
    Route::get('/tickets/{ticket}/kb',[TicketController::class,'kb']);

    Route::get('/users',[UserController::class,'index']);
    Route::get('/groups',[GroupController::class,'index']);
    Route::post('/groups',[GroupController::class,'store']);
    Route::get('/groups/{group}',[GroupController::class,'show']);
    Route::patch('/groups/{group}',[GroupController::class,'update']);
    Route::delete('/groups/{group}',[GroupController::class,'destroy']);
    Route::post('/groups/{group}/members',[GroupController::class,'addMember']);
    Route::delete('/groups/{group}/members/{user}',[GroupController::class,'removeMember']);

    Route::get('/queues',[QueueController::class,'index']);
    Route::apiResource('saved-filters',SavedFilterController::class)->parameters(['saved-filters'=>'savedFilter']);

    Route::get('/dashboard/summary',[DashboardController::class,'summary']);
    Route::get('/reports/tickets.csv',[ReportController::class,'ticketsCsv']);

    Route::get('/kb/articles',[KbArticleController::class,'index']);
    Route::post('/kb/articles',[KbArticleController::class,'store']);
    Route::get('/kb/articles/{article}',[KbArticleController::class,'show']);
    Route::patch('/kb/articles/{article}',[KbArticleController::class,'update']);
    Route::delete('/kb/articles/{article}',[KbArticleController::class,'destroy']);
    Route::get('/kb/articles/{article}/comments',[KbArticleController::class,'comments']);
    Route::post('/kb/articles/{article}/comments',[KbArticleController::class,'comment']);
    Route::post('/kb/articles/{article}/flag',[KbArticleController::class,'flag']);
    Route::post('/kb/articles/{article}/helpful',[KbArticleController::class,'helpful']);
    Route::post('/kb/articles/{article}/link',[KbArticleController::class,'link']);

    Route::middleware('can:admin')->prefix('admin')->group(function () {
        Route::apiResource('categories',CategoryController::class)->parameters(['categories'=>'item']);
        Route::apiResource('sla-definitions',SlaDefinitionController::class)->parameters(['sla-definitions'=>'item']);
        Route::apiResource('business-calendars',BusinessCalendarController::class);
        Route::apiResource('email-templates',EmailTemplateController::class)->parameters(['email-templates'=>'item']);
        Route::apiResource('users',AdminUserController::class);
        Route::get('/logs',[SystemLogController::class,'index']);
        Route::apiResource('groups',GroupController::class);
        Route::get('/priorities',fn()=>app(ConfigController::class)->show('priorities'));
        Route::patch('/priorities',fn(\Illuminate\Http\Request $r)=>app(ConfigController::class)->update($r,'priorities'));
        Route::get('/states',fn()=>app(ConfigController::class)->show('states'));
        Route::patch('/states',fn(\Illuminate\Http\Request $r)=>app(ConfigController::class)->update($r,'states'));
    });
});
