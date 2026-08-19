const { Client, GatewayIntentBits, PermissionFlagsBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const http = require('http');

// 1. Keep-Alive Web Server for Render Hosting Environment
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Turbo Paginated Unban System is running live!');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`📡 Web server active on port ${PORT}`);
});

// 2. Initialize Core Discord Framework Architecture
const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildBans]
});

const commands = [
    new SlashCommandBuilder()
        .setName('massunban')
        .setDescription('Force clears all server ban records at maximum safe speed')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(command => command.toJSON());

client.on('ready', async () => {
    console.log(`🚀 Success: System application authenticated as ${client.user.tag}`);
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    try {
        await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
        console.log('✅ Global slash command architecture successfully synced.');
    } catch (error) {
        console.error('❌ Synchronizer execution error:', error);
    }
});

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand() || interaction.commandName !== 'massunban') return;

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: "🛑 Access denied: Administrator authorization required.", ephemeral: true });
    }

    try {
        await interaction.deferReply();
        await interaction.editReply("⚡ Turbo Mode Activated! Running deep pagination scanning across all log depths...");

        let totalUnbanned = 0;
        let hasMoreBans = true;

        // Deep pagination processing loop structure running at hyper speed
        while (hasMoreBans) {
            // Pulls a maximum of 1,000 users relative to the API boundary parameters
            const banBatch = await interaction.guild.bans.fetch({ limit: 1000 }).catch(err => {
                throw new Error(`Could not read ban ledger list. Reason: ${err.message}`);
            });
            
            if (banBatch.size === 0) {
                hasMoreBans = false;
                break;
            }

            console.log(`📦 Fetched sequence block containing ${banBatch.size} target restrictions.`);
            
            for (const ban of banBatch.values()) {
                try {
                    await interaction.guild.bans.remove(ban.user.id, "High-speed mass unban tool.");
                    totalUnbanned++;
                } catch (apiErr) {
                    console.error(`Skipped operation target user ID ${ban.user.id}:`, apiErr.message);
                }
                
                // REDUCED TO 350ms: Clears 1,000 users in just 6 minutes safely without hitting rate limits
                await new Promise(resolve => setTimeout(resolve, 350));
            }

            // If the batch fetched was smaller than 1000, we hit the absolute end of the ban list
            if (banBatch.size < 1000) {
                hasMoreBans = false;
            }
        }

        if (totalUnbanned === 0) {
            return interaction.editReply("ℹ️ Verification checked: The server restriction index is already empty.");
        }

        await interaction.followUp(`🎉 Turbo Task Complete! Successfully cleared **${totalUnbanned}** restricted user records from the database.`);
    } catch (error) {
        console.error('Fatal thread handling loop execution error:', error);
        if (interaction.deferred) {
            await interaction.editReply(`❌ Critical system failure reading ledger limits: \`${error.message}\``);
        } else {
            await interaction.reply({ content: `❌ Critical system failure reading ledger limits: \`${error.message}\``, ephemeral: true });
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
