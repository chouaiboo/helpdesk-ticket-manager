<?php
namespace App\Policies;
use App\Models\KbArticle;
use App\Models\User;
class KbArticlePolicy {
    public function viewAny(User $user): bool { return true; }
    public function view(User $user, KbArticle $article): bool {
        return $article->state==='published' || $user->isAgentOrAbove() || $article->author_id===$user->id;
    }
    public function create(User $user): bool { return $user->isAgentOrAbove(); }
    public function update(User $user, KbArticle $article): bool { return $user->isLeadOrAbove() || $article->author_id===$user->id; }
    public function delete(User $user, KbArticle $article): bool { return $this->update($user,$article); }
}
