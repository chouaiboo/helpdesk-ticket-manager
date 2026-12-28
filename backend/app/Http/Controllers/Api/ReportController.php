<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Ticket;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
class ReportController extends Controller {
    public function ticketsCsv(Request $request): StreamedResponse {
        $filters=$request->only(['search','type','state','priority','group_id','assigned_to','scope','category']);
        $user=$request->user();
        return response()->streamDownload(function () use ($filters,$user) {
            $out=fopen('php://output','w');
            fputcsv($out,['number','type','short_description','category','subcategory','priority','state','channel','caller','assigned_to','assignment_group','sla_state','response_due_at','resolution_due_at','created_at','resolved_at']);
            Ticket::filtered($filters,$user)->with(['caller','assignee','assignmentGroup'])->latest()
                ->chunk(500,function ($tickets) use ($out) {
                    foreach ($tickets as $t) {
                        fputcsv($out,[$t->number,$t->type,$t->short_description,$t->category,$t->subcategory,$t->priority,$t->state,$t->channel,
                            $t->caller?->email,$t->assignee?->email,$t->assignmentGroup?->name,$t->slaState(),
                            $t->sla_response_due_at?->toIso8601String(),$t->sla_resolution_due_at?->toIso8601String(),
                            $t->created_at?->toIso8601String(),$t->resolved_at?->toIso8601String()]);
                    }
                });
            fclose($out);
        },'northdesk-tickets-'.now()->format('Ymd-His').'.csv',['Content-Type'=>'text/csv']);
    }
}
