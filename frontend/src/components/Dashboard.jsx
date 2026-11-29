
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { getCoffees, submitVote } from "../services/api";
import { useAuth } from "../context/useAuth";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, token, logout } = useAuth();

  const [coffees, setCoffees] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedRatings, setSelectedRatings] = useState({});
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCoffees = useCallback(async () => {
    try {
      const data = await getCoffees();
      setCoffees(data.coffees || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load coffees. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getCoffees()
      .then((data) => {
        if (active) {
          setCoffees(data.coffees || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Unable to load coffees. Please try again.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    return ["All", ...new Set(coffees.map((coffee) => coffee.category))];
  }, [coffees]);

  const filteredCoffees = useMemo(() => {
    return coffees.filter((coffee) => {
      const matchesSearch =
        coffee.name.toLowerCase().includes(search.toLowerCase()) ||
        coffee.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || coffee.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [coffees, search, category]);

  const leaderboard = useMemo(() => {
    return [...coffees]
      .sort((a, b) => b.averageRating - a.averageRating)
      .slice(0, 3);
  }, [coffees]);

  const handleVote = async (coffeeId) => {
    const rating = selectedRatings[coffeeId];

    if (!rating) {
      setError("Please select a star rating first.");
      return;
    }

    try {
      setVotingId(coffeeId);
      setError("");
      setMessage("");

      const result = await submitVote(coffeeId, rating, token);

      setMessage(result.message);
      setSelectedRatings((previous) => ({
        ...previous,
        [coffeeId]: ""
      }));

      await loadCoffees();
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not submit your vote."
      );
    } finally {
      setVotingId("");
    }
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <a href="/" className="dashboard-brand">☕ BREW<span>Vote</span></a>

        <div className="dashboard-user">
          <span>Welcome, {user?.name || "Coffee Lover"}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      <section className="dashboard-hero">
        <p className="dashboard-eyebrow">DISCOVER • TASTE • RATE</p>
        <h1>Every Cup Has a Story.</h1>
        <h2>Every Vote Counts.</h2>
        <p>Discover your next favourite coffee and share your experience.</p>
      </section>

      <main className="dashboard-content">
        <section className="coffee-controls">
          <input
            type="search"
            placeholder="Search your favourite coffee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="category-filters">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "selected" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        {error && <p className="dashboard-error">{error}</p>}
        {message && <p className="dashboard-success">{message}</p>}

        <section className="coffee-section">
          <div className="section-heading">
            <div>
              <p className="dashboard-eyebrow">OUR COLLECTION</p>
              <h2>Explore Coffees</h2>
            </div>
            <span>{filteredCoffees.length} coffees</span>
          </div>

          {loading ? (
            <p className="dashboard-status">Loading delicious coffees...</p>
          ) : filteredCoffees.length === 0 ? (
            <p className="dashboard-status">No coffees found.</p>
          ) : (
            <div className="coffee-grid">
              {filteredCoffees.map((coffee) => (
                <article className="coffee-card" key={coffee._id}>
                  <div className="coffee-image">
                    {coffee.image ? (
                      <img src={coffee.image} alt={coffee.name} />
                    ) : (
                      <span>☕</span>
                    )}
                    <span className="coffee-category">{coffee.category}</span>
                  </div>

                  <div className="coffee-details">
                    <h3>{coffee.name}</h3>
                    <p>{coffee.description}</p>

                    <div className="coffee-rating">
                      <span>★ {coffee.averageRating || "0.0"}</span>
                      <small>({coffee.voteCount || 0} votes)</small>
                    </div>

                    <div className="star-picker">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          aria-label={`Rate ${star} stars`}
                          className={
                            star <= (selectedRatings[coffee._id] || 0)
                              ? "star active"
                              : "star"
                          }
                          onClick={() =>
                            setSelectedRatings((previous) => ({
                              ...previous,
                              [coffee._id]: star
                            }))
                          }
                        >
                          ★
                        </button>
                      ))}
                    </div>

                    <button
                      className="vote-button"
                      disabled={votingId === coffee._id}
                      onClick={() => handleVote(coffee._id)}
                    >
                      {votingId === coffee._id ? "Submitting..." : "Submit Vote"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="leaderboard-section">
          <p className="dashboard-eyebrow">COMMUNITY FAVOURITES</p>
          <h2>🏆 Coffee Leaderboard</h2>

          <div className="leaderboard-list">
            {leaderboard.map((coffee, index) => (
              <div className="leaderboard-item" key={coffee._id}>
                <span className="leaderboard-rank">
                  {["🥇", "🥈", "🥉"][index]}
                </span>
                <span className="leaderboard-name">{coffee.name}</span>
                <span className="leaderboard-score">
                  ★ {coffee.averageRating || "0.0"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="dashboard-footer">
        <h3>BREWVote ☕</h3>
        <p>Crafted for coffee lovers. Every opinion matters.</p>
      </footer>
    </div>
  );
}
