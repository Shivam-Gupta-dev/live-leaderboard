import Redis from "ioredis";
import express from "express";

const app = express();
app.use(express.json());
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

const asyncHandler = (handler) => (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
};

app.post("/post/:id/view", asyncHandler(async (req, res) => {
    const id = req.params.id.trim();

    if (!id) {
        return res.status(400).json({error: "Player id is required."});
    }

    // const score = Number(await redis.zincrby('leaderboard', 1, id));
    const zAddResponse = await redis.zadd('leaderboard', 1, id);
    const rank = await redis.zrevrank('leaderboard', id);

    res.json({
        message: "Score incremented by 1.",
        userId: id,
        score: zAddResponse,
        rank: rank + 1,
    });
}));

app.post("/leaderboard/score", asyncHandler(async (req, res) => {
    const {id, score} = req.body;
    const playerId = typeof id === "string" ? id.trim() : "";
    const scoreChange = Number(score);

    if (!playerId || !Number.isFinite(scoreChange)) {
        return res.status(400).json({error: "A player id and numeric score are required."});
    }

    // const zAddResponse = await redis.zadd('leaderboard', 'INCR', scoreChange, playerId);
    const result = Number(await redis.zincrby('leaderboard', scoreChange, playerId));

    // res.json({zAddResponse});
    res.json({message: `Score updated by ${scoreChange}.`, userId: playerId, score: result});
}));

app.get("/leaderboard", asyncHandler(async (req, res) => {
    const top10 = await redis.zrange('leaderboard', 0, 9, 'REV', 'WITHSCORES');
    let formattedTop10 = [];
    top10.forEach((value, index) => {
        if (index % 2 === 0) {
            formattedTop10.push({userId: value, score: Number(top10[index + 1]), rank: index / 2 + 1});
        }
    });
    res.json({leaderboard: formattedTop10});
}));

app.get("/leaderboard/:userId/rank", asyncHandler(async (req, res) => {
    const {userId} = req.params;
    const [rank, score] = await Promise.all([
        redis.zrevrank('leaderboard', userId),
        redis.zscore('leaderboard', userId),
    ]);

    res.json({
        userId,
        rank: rank !== null ? rank + 1 : null,
        score: score !== null ? Number(score) : null,
    });
}));

app.post('/leaderboard/reset', asyncHandler(async (req, res) => {
    await redis.del('leaderboard');
    res.json({message: "Leaderboard has been reset."});
}));

app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({error: "The leaderboard service is unavailable."});
});

app.listen(3000, () => {
    console.log("Server is running on port http://localhost:3000");
});
