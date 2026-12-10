<template>
    <div class="editorial-page">
        <main class="editorial-main">
            <header class="editorial-home-heading">
                <h1>{{ isKhmer ? 'អត្ថបទ' : 'Blog' }}</h1>
                <p>{{ isKhmer ? 'កំណត់ចំណាំអំពីការអភិវឌ្ឍកម្មវិធី បច្ចេកវិទ្យា និងឧបករណ៍ឌីជីថលសម្រាប់កម្ពុជា។' : 'Notes on software, technology, and building useful digital tools for Cambodia.' }}</p>
                <nav class="editorial-links" :aria-label="isKhmer ? 'ទំព័រសំខាន់' : 'Portfolio sections'">
                    <router-link to="/projects">{{ isKhmer ? 'គម្រោង' : 'Projects' }}</router-link>
                    <router-link to="/about">{{ isKhmer ? 'អំពីខ្ញុំ' : 'About' }}</router-link>
                    <a href="#tools">{{ isKhmer ? 'ឧបករណ៍' : 'Tools' }}</a>
                </nav>
            </header>

            <section id="journal" aria-labelledby="writing-title">
                <div class="editorial-section-heading">
                    <div>
                        <h2 id="writing-title">{{ isKhmer ? 'កំណត់ត្រាបច្ចេកទេស' : 'Writing' }}</h2>
                        <p>{{ isKhmer ? 'អត្ថបទថ្មីៗពី Dev.to' : 'Recent articles from Dev.to' }}</p>
                    </div>
                    <label class="editorial-search">
                        <span class="sr-only">{{ isKhmer ? 'ស្វែងរកអត្ថបទ' : 'Search articles' }}</span>
                        <input v-model="searchQuery" type="search" :placeholder="isKhmer ? 'ស្វែងរកអត្ថបទ…' : 'Search articles…'" />
                    </label>
                </div>

                <details class="editorial-filters">
                    <summary>{{ isKhmer ? 'តម្រងប្រធានបទ' : 'Filter by topic' }}<span v-if="selectedTags.length"> · {{ selectedTags.join(', ') }}</span></summary>
                    <div class="editorial-filter-list">
                        <button type="button" @click="resetFilters" :class="{ 'is-active': selectedTags.length === 0 }">{{ isKhmer ? 'ទាំងអស់' : 'All topics' }}</button>
                        <button v-for="tag in popularTags" :key="tag" type="button" @click="toggleTag(tag)" :class="{ 'is-active': selectedTags.includes(tag) }">#{{ tag }}</button>
                    </div>
                </details>

                <div v-if="loading" class="editorial-empty" role="status">{{ isKhmer ? 'កំពុងទាញយកអត្ថបទ…' : 'Loading articles…' }}</div>
                <div v-else-if="error" class="editorial-error" role="alert">
                    <p>{{ isKhmer ? 'មិនអាចទាញយកអត្ថបទបានទេ។' : 'Articles could not be loaded.' }} {{ error }}</p>
                    <button type="button" @click="fetchArticles">{{ isKhmer ? 'ព្យាយាមម្តងទៀត' : 'Try again' }}</button>
                </div>
                <div v-else-if="filteredArticles.length === 0" class="editorial-empty">
                    <p>{{ isKhmer ? 'រកមិនឃើញអត្ថបទដែលត្រូវនឹងការស្វែងរកទេ។' : 'No articles match your search.' }}</p>
                    <button type="button" @click="resetFilters">{{ isKhmer ? 'លុបតម្រង' : 'Clear filters' }}</button>
                </div>
                <div v-else>
                    <section v-for="group in paginatedArticlesByYear" :key="group.year" class="editorial-year" :aria-label="String(group.year)">
                        <h3>{{ group.year }}</h3>
                        <ol class="editorial-posts">
                            <li v-for="article in group.articles" :key="article.id">
                                <a :href="article.url" target="_blank" rel="noopener noreferrer">
                                    <span>{{ article.title }}</span>
                                    <time :datetime="article.published_at">{{ formatArchiveDate(article.published_at) }}</time>
                                </a>
                            </li>
                        </ol>
                    </section>
                    <nav v-if="totalPages > 1" class="editorial-pagination" :aria-label="isKhmer ? 'ទំព័រអត្ថបទ' : 'Article pagination'">
                        <button type="button" @click="currentPage = Math.max(1, currentPage - 1)" :disabled="currentPage === 1">{{ isKhmer ? '← មុន' : '← Previous' }}</button>
                        <span>{{ isKhmer ? `ទំព័រ ${currentPage} នៃ ${totalPages}` : `Page ${currentPage} of ${totalPages}` }}</span>
                        <button type="button" @click="currentPage = Math.min(totalPages, currentPage + 1)" :disabled="currentPage === totalPages">{{ isKhmer ? 'បន្ទាប់ →' : 'Next →' }}</button>
                    </nav>
                </div>
            </section>

            <section id="tools" class="editorial-directory" aria-labelledby="portfolio-title">
                <h2 id="portfolio-title">{{ isKhmer ? 'ស្វែងយល់បន្ថែម' : 'Explore' }}</h2>
                <p>{{ isKhmer ? 'គម្រោង បទពិសោធន៍ និងឧបករណ៍ឌីជីថលសម្រាប់ប្រទេសកម្ពុជា។' : 'Projects, experience, and digital tools for Cambodia.' }}</p>
                <ul class="editorial-directory-list">
                    <li><router-link to="/projects"><span>{{ isKhmer ? 'គម្រោង និងស្នាដៃ' : 'Projects and selected work' }}</span><span aria-hidden="true">↗</span></router-link></li>
                    <li><router-link to="/about"><span>{{ isKhmer ? 'ប្រវត្តិរូប និងបទពិសោធន៍' : 'About and experience' }}</span><span aria-hidden="true">↗</span></router-link></li>
                    <li><router-link to="/vehicle-tax"><span>{{ isKhmer ? 'មគ្គុទ្ទេសក៍ពន្ធយានយន្ត' : 'Cambodia vehicle tax guide' }}</span><span aria-hidden="true">↗</span></router-link></li>
                    <li><router-link to="/fuel-prices"><span>{{ isKhmer ? 'តម្លៃប្រេងឥន្ធនៈ' : 'Official fuel prices' }}</span><span aria-hidden="true">↗</span></router-link></li>
                    <li><router-link to="/public-services"><span>{{ isKhmer ? 'សេវាសាធារណៈ' : 'Public services guide' }}</span><span aria-hidden="true">↗</span></router-link></li>
                    <li><router-link to="/khmer-calendar"><span>{{ isKhmer ? 'ប្រតិទិនខ្មែរ' : 'Khmer calendar' }}</span><span aria-hidden="true">↗</span></router-link></li>
                </ul>
                <p class="editorial-note">{{ isKhmer ? 'ស្វែងរកឧបករណ៍ និងសេវាឌីជីថលផ្សេងទៀតពីម៉ឺនុយឧបករណ៍។' : 'Find the full collection of utilities in the Tools menu.' }}</p>
            </section>
        </main>
    </div>
</template>

<script>
// Home Page - Dev.to Blog Articles Feed
import logger from '@/utils/logger'
import { useLanguage } from '@/composables/useLanguage'

export default {
    name: 'BlogView',
    setup() {
        const { isKhmer } = useLanguage();
        return { isKhmer };
    },
    data() {
        return {
            articles: [],
            loading: true,
            error: null,
            selectedTags: [],
            searchQuery: '',
            currentPage: 1,
            itemsPerPage: 12
        }
    },
    computed: {
        allTags() {
            // Extract all tags from articles and count occurrences
            const tagCounts = {};
            this.articles.forEach(article => {
                article.tag_list.forEach(tag => {
                    tagCounts[tag] = (tagCounts[tag] || 0) + 1;
                });
            });
            return tagCounts;
        },
        popularTags() {
            // Get top 10 most popular tags
            return Object.entries(this.allTags)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([tag]) => tag);
        },
        filteredArticles() {
            let filtered = this.articles;

            // Filter by selected tags
            if (this.selectedTags.length > 0) {
                filtered = filtered.filter(article => this.selectedTags.some(tag => article.tag_list.includes(tag)));
            }

            // Filter by search query
            if (this.searchQuery) {
                const query = this.searchQuery.toLowerCase();
                filtered = filtered.filter(article =>
                    article.title.toLowerCase().includes(query) ||
                    (article.description && article.description.toLowerCase().includes(query)) ||
                    article.tag_list.some(tag => tag.toLowerCase().includes(query)));
            }

            // Sort by date (newest first)
            return filtered.sort((a, b) => {
                return new Date(b.published_at) - new Date(a.published_at);
            });
        },
        paginatedArticles() {
            const start = (this.currentPage - 1) * this.itemsPerPage;
            const end = start + this.itemsPerPage;
            return this.filteredArticles.slice(start, end);
        },
        paginatedArticlesByYear() {
            const groups = new Map();
            this.paginatedArticles.forEach(article => {
                const year = new Date(article.published_at).getFullYear();
                if (!groups.has(year)) groups.set(year, []);
                groups.get(year).push(article);
            });
            return [...groups.entries()]
                .sort((a, b) => b[0] - a[0])
                .map(([year, articles]) => ({ year, articles }));
        },
        totalPages() {
            return Math.ceil(this.filteredArticles.length / this.itemsPerPage);
        }
    },
    watch: {
        searchQuery() {
            this.currentPage = 1;
        }
    },
    async mounted() {
        await this.fetchArticles();
    },
    methods: {
        async fetchArticles() {
            this.loading = true;
            this.error = null;

            try {
                // Fetch top articles from dev.to with data science tag
                const response = await fetch('https://dev.to/api/articles?tag=datascience&top=30');

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const articles = await response.json();
                // Sort articles by date (newest first)
                this.articles = articles.sort((a, b) => {
                    return new Date(b.published_at) - new Date(a.published_at);
                });
            } catch (err) {
                logger.error('Error fetching articles:', err);
                this.error = err.message || 'Failed to load articles';
            } finally {
                this.loading = false;
            }
        },
        toggleTag(tag) {
            if (this.selectedTags.includes(tag)) {
                this.selectedTags = this.selectedTags.filter(t => t !== tag);
            } else {
                this.selectedTags = [...this.selectedTags, tag];
            }
            this.currentPage = 1; // Reset to first page when filtering
        },
        resetFilters() {
            this.selectedTags = [];
            this.searchQuery = '';
            this.currentPage = 1;
        },
        formatArchiveDate(dateString) {
            if (!dateString) return '';
            const date = new Date(dateString);
            if (Number.isNaN(date.getTime())) return '';
            return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' })
                .format(date)
                .replace(' ', '-');
        }
    }
}
</script>
