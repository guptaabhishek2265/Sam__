const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

class VisualComparator {
    constructor() {
        this.baselinesDir = path.join(__dirname, 'baselines');
        this.currentDir = path.join(__dirname, 'current');
        this.diffsDir = path.join(__dirname, 'diffs');

        // Ensure directories exist
        [this.baselinesDir, this.currentDir, this.diffsDir].forEach(dir => {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
        });
    }

    async compareImages(baselinePath, currentPath, diffPath) {
        if (!fs.existsSync(baselinePath)) {
            console.log(`No baseline found for ${path.basename(baselinePath)}. Creating baseline...`);
            fs.copyFileSync(currentPath, baselinePath);
            return { match: true, isNewBaseline: true };
        }

        const baseline = PNG.sync.read(fs.readFileSync(baselinePath));
        const current = PNG.sync.read(fs.readFileSync(currentPath));

        const { width, height } = baseline;
        const diff = new PNG({ width, height });

        const numDiffPixels = pixelmatch(
            baseline.data,
            current.data,
            diff.data,
            width,
            height,
            { threshold: 0.1 }
        );

        if (numDiffPixels > 0) {
            fs.writeFileSync(diffPath, PNG.sync.write(diff));
            console.log(`❌ Visual difference detected: ${numDiffPixels} pixels differ`);
            return { match: false, diffPixels: numDiffPixels };
        }

        console.log(`✅ Images match perfectly`);
        return { match: true, diffPixels: 0 };
    }

    async runComparison() {
        const currentFiles = fs.readdirSync(this.currentDir).filter(f => f.endsWith('.png'));

        if (currentFiles.length === 0) {
            console.log('No current screenshots found. Run tests first.');
            return;
        }

        console.log(`Comparing ${currentFiles.length} screenshots...`);

        for (const filename of currentFiles) {
            const baselinePath = path.join(this.baselinesDir, filename);
            const currentPath = path.join(this.currentDir, filename);
            const diffPath = path.join(this.diffsDir, filename);

            console.log(`\nComparing: ${filename}`);
            const result = await this.compareImages(baselinePath, currentPath, diffPath);

            if (!result.match && !result.isNewBaseline) {
                console.log(`Diff saved to: ${diffPath}`);
            }
        }
    }
}

// Run comparison if called directly
if (require.main === module) {
    const comparator = new VisualComparator();
    comparator.runComparison().catch(console.error);
}

module.exports = VisualComparator;