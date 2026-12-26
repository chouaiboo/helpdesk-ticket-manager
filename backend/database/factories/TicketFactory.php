<?php
namespace Database\Factories;
use App\Models\Ticket;
use App\Models\User;
use App\Services\PriorityMatrix;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<Ticket> */
class TicketFactory extends Factory {
    protected $model=Ticket::class;
    public function definition(): array {
        $impact=fake()->numberBetween(1,3); $urgency=fake()->numberBetween(1,3);
        return ['type'=>fake()->randomElement(Ticket::TYPES),
            'short_description'=>fake()->sentence(6),'description'=>fake()->paragraph(),
            'category'=>fake()->randomElement(['Hardware','Software','Network','Access','Email']),
            'subcategory'=>null,'impact'=>$impact,'urgency'=>$urgency,
            'priority'=>PriorityMatrix::priority($impact,$urgency),
            'state'=>'new','channel'=>fake()->randomElement(['portal','email','phone','chat','api']),
            'caller_id'=>User::factory()];
    }
}
