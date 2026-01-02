import asyncio
import aiohttp
import time
import random
from typing import List, Set
import sys
import os
from concurrent.futures import ThreadPoolExecutor
import threading
from datetime import datetime
import json
import re
import base64

asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

try:
    from colorama import init, Fore, Back, Style
    init(autoreset=True)
    COLORS_AVAILABLE = True
except ImportError:
    COLORS_AVAILABLE = False
    class Fore:
        RED = GREEN = YELLOW = BLUE = MAGENTA = CYAN = WHITE = RESET = ""
    class Style:
        BRIGHT = DIM = RESET_ALL = ""

class DiscordSpammer:
    def __init__(self):
        self.valid_tokens = []
        self.words = []
        self.session = None
        self.delay_range = (0.3, 0.8)
        self.max_concurrent = 20
        self.rate_limit_global = asyncio.Semaphore(100)
        self.stats = {
            'messages_sent': 0,
            'messages_failed': 0,
            'tokens_validated': 0,
            'start_time': None
        }
        self.running = True
    
    def clear_screen(self):
        os.system('cls' if os.name == 'nt' else 'clear')
    
    def print_banner(self):
        banner = f"""{Fore.CYAN}{Style.BRIGHT}
┌─────────────────────────────────────┐
│                                     │
│       {Fore.MAGENTA}Leak Hub Discord Tool{Fore.CYAN}         │
│                                     │ 
├─────────────────────────────────────┤
│                                     │
│  {Fore.YELLOW}1{Fore.CYAN} - Joiner                         │
│  {Fore.YELLOW}2{Fore.CYAN} - Chatter                        │
│  {Fore.YELLOW}3{Fore.CYAN} - Exit                           │
│                                     │
└─────────────────────────────────────┘
{Style.RESET_ALL}"""
        
        print(banner)
    
    def print_stats(self):
        if self.stats['start_time']:
            elapsed = time.time() - self.stats['start_time']
            rate = self.stats['messages_sent'] / elapsed if elapsed > 0 else 0
            print(f"{Fore.GREEN}[STATS] Messages: {self.stats['messages_sent']} | Failed: {self.stats['messages_failed']} | Rate: {rate:.2f}/sec{Style.RESET_ALL}")
    
    async def set_custom_activity(self, token: str, semaphore: asyncio.Semaphore) -> bool:
        async with semaphore:
            headers = {
                'Authorization': token,
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
                'X-Super-Properties': 'eyJvcyI6IldpbmRvd3MiLCJicm93c2VyIjoiQ2hyb21lIiwiZGV2aWNlIjoiIiwic3lzdGVtX2xvY2FsZSI6ImVuLVVTIiwiYnJvd3Nlcl91c2VyX2FnZW50IjoiTW96aWxsYS81LjAgKFdpbmRvd3MgTlQgMTAuMDsgV2luNjQ7IHg2NCkgQXBwbGVXZWJLaXQvNTM3LjM2IChLSFRNTCwgbGlrZSBHZWNrbykgQ2hyb21lLzEyNi4wLjAuMCBTYWZhcmkvNTM3LjM2IiwiYnJvd3Nlcl92ZXJzaW9uIjoiMTI2LjAuMC4wIiwib3NfdmVyc2lvbiI6IjEwIiwicmVmZXJyZXIiOiIiLCJyZWZlcnJpbmdfZG9tYWluIjoiIiwicmVmZXJyaW5nX2N1cnJlbnQiOiIiLCJyZWZlcnJpbmRfZG9tYWluX2N1cnJlbnQiOiIiLCJyZWxlYXNlX2NoYW5uZWwiOiJzdGFibGUiLCJjbGllbnRfYnVpbGRfbnVtYmVyIjoyODUwNjMsImNsaWVudF9ldmVudF9zb3VyY2UiOm51bGx9',
                'X-Discord-Locale': 'en-US',
                'Origin': 'https://discord.com',
                'Referer': 'https://discord.com/channels/@me'
            }
            
            payload = {
                "status": "online",
                "activities": [{
                    "name": ".gg/sphere",
                    "type": 0,
                    "timestamps": {
                        "start": int(time.time() * 1000)
                    }
                }]
            }
            
            try:
                async with self.session.patch('https://discord.com/api/v9/users/@me/settings', 
                                           headers=headers, json=payload) as response:
                    if response.status in [200, 204]:
                        print(f"{Fore.GREEN}[✓] Activity set for token{Style.RESET_ALL}")
                        return True
                    else:
                        print(f"{Fore.RED}[✗] Failed to set activity: {response.status}{Style.RESET_ALL}")
                        return False
            except Exception as e:
                print(f"{Fore.RED}[✗] Activity error: {str(e)[:30]}{Style.RESET_ALL}")
                return False
    
    async def validate_token(self, token: str, semaphore: asyncio.Semaphore) -> tuple:
        async with semaphore:
            headers = {
                'Authorization': token,
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
                'X-Super-Properties': 'eyJvcyI6IldpbmRvd3MiLCJicm93c2VyIjoiQ2hyb21lIiwiZGV2aWNlIjoiIiwic3lzdGVtX2xvY2FsZSI6ImVuLVVTIiwiYnJvd3Nlcl91c2VyX2FnZW50IjoiTW96aWxsYS81LjAgKFdpbmRvd3MgTlQgMTAuMDsgV2luNjQ7IHg2NCkgQXBwbGVXZWJLaXQvNTM3LjM2IChLSFRNTCwgbGlrZSBHZWNrbykgQ2hyb21lLzEyNi4wLjAuMCBTYWZhcmkvNTM3LjM2IiwiYnJvd3Nlcl92ZXJzaW9uIjoiMTI2LjAuMC4wIiwib3NfdmVyc2lvbiI6IjEwIiwicmVmZXJyZXIiOiIiLCJyZWZlcnJpbmdfZG9tYWluIjoiIiwicmVmZXJyaW5nX2N1cnJlbnQiOiIiLCJyZWZlcnJpbmRfZG9tYWluX2N1cnJlbnQiOiIiLCJyZWxlYXNlX2NoYW5uZWwiOiJzdGFibGUiLCJjbGllbnRfYnVpbGRfbnVtYmVyIjoyODUwNjMsImNsaWVudF9ldmVudF9zb3VyY2UiOm51bGx9',
                'X-Discord-Locale': 'en-US',
                'Origin': 'https://discord.com',
                'Referer': 'https://discord.com/channels/@me'
            }
            
            try:
                async with self.session.get('https://discord.com/api/v10/users/@me', headers=headers) as response:
                    if response.status == 200:
                        data = await response.json()
                        username = f"{data.get('username', 'Unknown')}#{data.get('discriminator', '0000')}"
                        print(f"{Fore.GREEN}[✓] {username}{Style.RESET_ALL}")
                        self.stats['tokens_validated'] += 1
                        
                        await self.set_custom_activity(token, semaphore)
                        
                        return token, True, username
                    elif response.status == 401:
                        print(f"{Fore.RED}[✗] Invalid token{Style.RESET_ALL}")
                        return token, False, None
                    elif response.status == 403:
                        try:
                            error_text = await response.text()
                            if 'captcha' in error_text.lower() or 'verify' in error_text.lower():
                                print(f"{Fore.YELLOW}[!] CAPTCHA required{Style.RESET_ALL}")
                                return token, False, None
                            else:
                                print(f"{Fore.RED}[✗] Banned/locked{Style.RESET_ALL}")
                                return token, False, None
                        except:
                            print(f"{Fore.RED}[✗] Banned/locked{Style.RESET_ALL}")
                            return token, False, None
                    else:
                        print(f"{Fore.RED}[✗] Status: {response.status}{Style.RESET_ALL}")
                        return token, False, None
            except Exception as e:
                print(f"{Fore.RED}[✗] Error: {str(e)[:30]}{Style.RESET_ALL}")
                return token, False, None
    
    async def join_server(self, token: str, invite_code: str, semaphore: asyncio.Semaphore) -> bool:
        async with semaphore:
            headers = {
                'Authorization': token,
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
                'X-Super-Properties': 'eyJvcyI6IldpbmRvd3MiLCJicm93c2VyIjoiQ2hyb21lIiwiZGV2aWNlIjoiIiwic3lzdGVtX2xvY2FsZSI6ImVuLVVTIiwiYnJvd3Nlcl91c2VyX2FnZW50IjoiTW96aWxsYS81LjAgKFdpbmRvd3MgTlQgMTAuMDsgV2luNjQ7IHg2NCkgQXBwbGVXZWJLaXQvNTM3LjM2IChLSFRNTCwgbGlrZSBHZWNrbykgQ2hyb21lLzEyNi4wLjAuMCBTYWZhcmkvNTM3LjM2IiwiYnJvd3Nlcl92ZXJzaW9uIjoiMTI2LjAuMC4wIiwib3NfdmVyc2lvbiI6IjEwIiwicmVmZXJyZXIiOiIiLCJyZWZlcnJpbmdfZG9tYWluIjoiIiwicmVmZXJyaW5nX2N1cnJlbnQiOiIiLCJyZWZlcnJpbmRfZG9tYWluX2N1cnJlbnQiOiIiLCJyZWxlYXNlX2NoYW5uZWwiOiJzdGFibGUiLCJjbGllbnRfYnVpbGRfbnVtYmVyIjoyODUwNjMsImNsaWVudF9ldmVudF9zb3VyY2UiOm51bGx9',
                'X-Context-Properties': 'eyJsb2NhdGlvbiI6IkpvaW4gR3VpbGQgSW52aXRlIFBhZ2UiLCJsb2NhdGlvbl9ndWlsZF9pZCI6IjExMjM0NTY3ODkwMTIzNDU2IiwibG9jYXRpb25fY2hhbm5lbF9pZCI6IjExMjM0NTY3ODkwMTIzNDU2IiwibG9jYXRpb25fY2hhbm5lbF90eXBlIjowfQ==',
                'X-Discord-Locale': 'en-US',
                'X-Debug-Options': 'bugReporterEnabled',
                'Origin': 'https://discord.com',
                'Referer': 'https://discord.com/channels/@me',
                'Accept': '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Sec-Fetch-Dest': 'empty',
                'Sec-Fetch-Mode': 'cors',
                'Sec-Fetch-Site': 'same-origin',
                'TE': 'trailers'
            }
            
            max_retries = 3
            for attempt in range(max_retries):
                try:
                    async with self.session.post(f'https://discord.com/api/v10/invites/{invite_code}', 
                                               headers=headers, json={}) as response:
                        if response.status == 200:
                            data = await response.json()
                            guild_name = data.get('guild', {}).get('name', 'Unknown')
                            print(f"{Fore.GREEN}[✓] Joined: {guild_name}{Style.RESET_ALL}")
                            return True
                        elif response.status == 401:
                            print(f"{Fore.RED}[✗] Invalid token{Style.RESET_ALL}")
                            return False
                        elif response.status == 403:
                            try:
                                error_data = await response.json()
                                if 'captcha_key' in error_data or 'captcha_sitekey' in error_data:
                                    print(f"{Fore.YELLOW}[!] CAPTCHA required{Style.RESET_ALL}")
                                    return False
                                else:
                                    print(f"{Fore.RED}[✗] Banned/locked{Style.RESET_ALL}")
                                    return False
                            except:
                                print(f"{Fore.RED}[✗] Banned/locked{Style.RESET_ALL}")
                                return False
                        elif response.status == 429:
                            retry_after = (await response.json()).get('retry_after', 1)
                            print(f"{Fore.YELLOW}[!] Rate limited: {retry_after}s{Style.RESET_ALL}")
                            await asyncio.sleep(retry_after)
                        elif response.status == 400:
                            try:
                                error_data = await response.json()
                                if 'code' in error_data and error_data['code'] == 50000:
                                    print(f"{Fore.YELLOW}[!] Already in server{Style.RESET_ALL}")
                                    return True
                                elif 'captcha_key' in error_data or 'captcha_sitekey' in error_data:
                                    print(f"{Fore.YELLOW}[!] CAPTCHA required{Style.RESET_ALL}")
                                    return False
                                else:
                                    print(f"{Fore.RED}[✗] Status: {response.status}{Style.RESET_ALL}")
                                    return False
                            except:
                                print(f"{Fore.RED}[✗] Status: {response.status}{Style.RESET_ALL}")
                                return False
                        else:
                            try:
                                response_text = await response.text()
                                if 'captcha' in response_text.lower() or 'verify' in response_text.lower():
                                    print(f"{Fore.YELLOW}[!] Possible CAPTCHA{Style.RESET_ALL}")
                                    return False
                            except:
                                pass
                            
                            print(f"{Fore.RED}[✗] Status: {response.status}{Style.RESET_ALL}")
                            if attempt < max_retries - 1:
                                await asyncio.sleep(2 ** attempt)
                            else:
                                return False
                except Exception as e:
                    print(f"{Fore.RED}[✗] Error: {str(e)[:30]}{Style.RESET_ALL}")
                    if attempt < max_retries - 1:
                        await asyncio.sleep(2 ** attempt)
                    else:
                        return False
            
            return False
    
    async def check_guild_membership(self, token: str, guild_id: str, semaphore: asyncio.Semaphore) -> tuple:
        async with semaphore:
            headers = {
                'Authorization': token,
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
            }
            
            try:
                async with self.session.get(f'https://discord.com/api/v10/guilds/{guild_id}', headers=headers) as response:
                    if response.status == 200:
                        data = await response.json()
                        print(f"{Fore.GREEN}[✓] In guild: {data.get('name', 'Unknown')[:20]}{Style.RESET_ALL}")
                        return token, True
                    else:
                        print(f"{Fore.RED}[✗] Not in guild{Style.RESET_ALL}")
                        return token, False
            except Exception as e:
                print(f"{Fore.RED}[✗] Error: {str(e)[:30]}{Style.RESET_ALL}")
                return token, False
    
    async def send_message_fast(self, token: str, channel_id: str, message: str, token_index: int) -> bool:
        async with self.rate_limit_global:
            headers = {
                'Authorization': token,
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
            }
            
            payload = {'content': message}
            
            try:
                async with self.session.post(f'https://discord.com/api/v10/channels/{channel_id}/messages', 
                                           headers=headers, json=payload) as response:
                    if response.status == 200:
                        self.stats['messages_sent'] += 1
                        print(f"{Fore.GREEN}[{token_index:02d}] Sent: {message[:30]}...{Style.RESET_ALL}")
                        return True
                    elif response.status == 429:
                        retry_after = (await response.json()).get('retry_after', 1)
                        print(f"{Fore.YELLOW}[{token_index:02d}] Rate limited: {retry_after}s{Style.RESET_ALL}")
                        await asyncio.sleep(retry_after)
                        return False
                    else:
                        self.stats['messages_failed'] += 1
                        print(f"{Fore.RED}[{token_index:02d}] Failed: {response.status}{Style.RESET_ALL}")
                        return False
            except Exception as e:
                self.stats['messages_failed'] += 1
                print(f"{Fore.RED}[{token_index:02d}] Error: {str(e)[:30]}{Style.RESET_ALL}")
                return False
    
    def load_tokens(self) -> List[str]:
        try:
            script_dir = os.path.dirname(os.path.abspath(__file__))
            file_path = os.path.join(script_dir, 'tokens.txt')
            
            if not os.path.exists(file_path):
                file_path = 'tokens.txt'
            
            with open(file_path, 'r', encoding='utf-8') as f:
                raw_tokens = [line.strip() for line in f.readlines() if line.strip()]
            
            valid_format_tokens = []
            invalid_format_tokens = []
            
            for token in raw_tokens:
                if self.is_valid_token_format(token):
                    valid_format_tokens.append(token)
                else:
                    invalid_format_tokens.append(token)
            
            if invalid_format_tokens:
                print(f"{Fore.YELLOW}[!] {len(invalid_format_tokens)} invalid tokens skipped{Style.RESET_ALL}")
            
            return valid_format_tokens
        except FileNotFoundError:
            print(f"{Fore.RED}[ERROR] tokens.txt not found!{Style.RESET_ALL}")
            return []
        except Exception as e:
            print(f"{Fore.RED}[ERROR] {str(e)}{Style.RESET_ALL}")
            return []
    
    def load_words(self) -> List[str]:
        try:
            script_dir = os.path.dirname(os.path.abspath(__file__))
            file_path = os.path.join(script_dir, 'words.txt')
            
            if not os.path.exists(file_path):
                file_path = 'words.txt'
                
            with open(file_path, 'r', encoding='utf-8') as f:
                words = [line.strip() for line in f.readlines() if line.strip()]
            return words
        except FileNotFoundError:
            print(f"{Fore.RED}[ERROR] words.txt not found!{Style.RESET_ALL}")
            return []
        except Exception as e:
            print(f"{Fore.RED}[ERROR] {str(e)}{Style.RESET_ALL}")
            return []
    
    async def validate_all_tokens_fast(self, tokens: List[str]) -> List[str]:
        semaphore = asyncio.Semaphore(self.max_concurrent)
        tasks = [self.validate_token(token, semaphore) for token in tokens]
        
        results = await asyncio.gather(*tasks, return_exceptions=True)
        valid_tokens = []
        
        for result in results:
            if isinstance(result, tuple) and result[1]:
                valid_tokens.append(result[0])
        
        return valid_tokens
    
    async def join_all_tokens(self, tokens: List[str], invite_code: str) -> bool:
        semaphore = asyncio.Semaphore(self.max_concurrent)
        tasks = [self.join_server(token, invite_code, semaphore) for token in tokens]
        
        results = await asyncio.gather(*tasks, return_exceptions=True)
        success_count = sum(1 for result in results if result is True)
        
        return success_count > 0
    
    async def check_guild_for_all_tokens_fast(self, tokens: List[str], guild_id: str) -> List[str]:
        semaphore = asyncio.Semaphore(self.max_concurrent)
        tasks = [self.check_guild_membership(token, guild_id, semaphore) for token in tokens]
        
        results = await asyncio.gather(*tasks, return_exceptions=True)
        guild_tokens = []
        
        for result in results:
            if isinstance(result, tuple) and result[1]:
                guild_tokens.append(result[0])
        
        return guild_tokens
    
    async def spam_messages_fast(self, tokens: List[str], channel_id: str, messages: List[str], user_ids: List[str] = None):
        if not tokens or not messages:
            print(f"{Fore.RED}[ERROR] No tokens or messages!{Style.RESET_ALL}")
            return
        
        print(f"{Fore.MAGENTA}[SPAMMING] {len(tokens)} accounts{Style.RESET_ALL}")
        
        if user_ids:
            ping_text = " " + " ".join([f"<@{user_id}>" for user_id in user_ids])
        
        self.stats['start_time'] = time.time()
        message_index = 0
        round_count = 0
        
        try:
            while self.running:
                round_count += 1
                current_message = messages[message_index % len(messages)]
                full_message = current_message + ping_text
                
                tasks = []
                for i, token in enumerate(tokens):
                    task = self.send_message_fast(token, channel_id, full_message, i+1)
                    tasks.append(task)
                
                await asyncio.gather(*tasks, return_exceptions=True)
                
                message_index += 1
                if message_index >= len(messages):
                    message_index = 0
                
                self.print_stats()
                
                delay = random.uniform(*self.delay_range)
                await asyncio.sleep(delay)
                
        except KeyboardInterrupt:
            self.running = False
            print(f"{Fore.YELLOW}[STOPPED] Interrupted{Style.RESET_ALL}")
            self.print_final_stats(round_count)
    
    def print_final_stats(self, rounds):
        elapsed = time.time() - self.stats['start_time'] if self.stats['start_time'] else 0
        avg_rate = self.stats['messages_sent'] / elapsed if elapsed > 0 else 0
        
        print(f"{Fore.CYAN}{Style.BRIGHT}FINAL STATS{Style.RESET_ALL}")
        print(f"{Fore.GREEN}Sent: {self.stats['messages_sent']}{Style.RESET_ALL}")
        print(f"{Fore.RED}Failed: {self.stats['messages_failed']}{Style.RESET_ALL}")
        print(f"{Fore.BLUE}Rounds: {rounds}{Style.RESET_ALL}")
        print(f"{Fore.YELLOW}Time: {elapsed:.2f}s{Style.RESET_ALL}")
        print(f"{Fore.MAGENTA}Rate: {avg_rate:.2f}/sec{Style.RESET_ALL}")
    
    async def run(self):
        self.print_banner()
        
        connector = aiohttp.TCPConnector(limit=100, limit_per_host=50)
        timeout = aiohttp.ClientTimeout(total=30)
        self.session = aiohttp.ClientSession(connector=connector, timeout=timeout)
        
        try:
            while True:
                command = input(f"{Fore.CYAN}> {Style.RESET_ALL}").strip().lower()
                
                if command == "1":
                    await self.joiner_menu()
                    self.clear_screen()
                    self.print_banner()
                elif command == "2":
                    await self.spam_menu()
                    self.clear_screen()
                    self.print_banner()
                elif command == "3":
                    print(f"{Fore.YELLOW}[EXIT] Goodbye!{Style.RESET_ALL}")
                    break
                else:
                    self.clear_screen()
                    self.print_banner()
                    continue
            
        finally:
            await self.session.close()
    
    async def joiner_menu(self):
        tokens = self.load_tokens()
        if not tokens:
            print(f"{Fore.RED}[ERROR] No tokens found{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        valid_tokens = await self.validate_all_tokens_fast(tokens)
        if not valid_tokens:
            print(f"{Fore.RED}[ERROR] No valid tokens{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        joinable_tokens = await self.filter_captcha_tokens(valid_tokens)
        if not joinable_tokens:
            print(f"{Fore.RED}[ERROR] All tokens need CAPTCHA{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        invite_link = input(f"{Fore.CYAN}[INVITE] Link: {Style.RESET_ALL}").strip()
        if not invite_link:
            print(f"{Fore.RED}[ERROR] Invite required{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        invite_code = None
        if "discord.gg/" in invite_link:
            invite_code = invite_link.split("discord.gg/")[-1].split("?")[0]
        elif "discord.com/invite/" in invite_link:
            invite_code = invite_link.split("discord.com/invite/")[-1].split("?")[0]
        elif len(invite_link) > 3 and len(invite_link) < 20:
            invite_code = invite_link
        
        if not invite_code or len(invite_code) < 3:
            print(f"{Fore.RED}[ERROR] Invalid invite{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        success = await self.join_all_tokens(joinable_tokens, invite_code)
        
        if success:
            print(f"{Fore.GREEN}[SUCCESS] Joined server{Style.RESET_ALL}")
        else:
            print(f"{Fore.RED}[ERROR] Failed to join{Style.RESET_ALL}")
            
        await asyncio.sleep(2)
    
    async def spam_menu(self):
        tokens = self.load_tokens()
        if not tokens:
            print(f"{Fore.RED}[ERROR] No tokens found{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        valid_tokens = await self.validate_all_tokens_fast(tokens)
        if not valid_tokens:
            print(f"{Fore.RED}[ERROR] No valid tokens{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        guild_id = input(f"{Fore.CYAN}[GUILD] ID: {Style.RESET_ALL}").strip()
        if not guild_id:
            print(f"{Fore.RED}[ERROR] Guild ID required{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        guild_tokens = await self.check_guild_for_all_tokens_fast(valid_tokens, guild_id)
        if not guild_tokens:
            print(f"{Fore.RED}[ERROR] No accounts in guild{Style.RESET_ALL}")
            await asyncio.sleep(2)
            return
        
        user_ids_input = input(f"{Fore.CYAN}[PING] User IDs (optional, comma separated, press Enter to skip): {Style.RESET_ALL}").strip()
        user_ids = []
        if user_ids_input:
            user_ids = [uid.strip() for uid in user_ids_input.split(',') if uid.strip()]
        
        try:
            delay_input = input(f"{Fore.CYAN}[DELAY] Seconds between messages (0-5.0): {Style.RESET_ALL}").strip()
            delay = float(delay_input)
            if delay < 0 or delay > 5000.0:
                delay = 0
                print(f"{Fore.YELLOW}[!] Using no delay: 0s{Style.RESET_ALL}")
        except:
            delay = 0
            print(f"{Fore.YELLOW}[!] Using no delay: 0s{Style.RESET_ALL}")
        
        self.delay_range = (delay, delay + 0.5)
        
        multi_channel = input(f"{Fore.CYAN}[MULTI] Use multiple channels? (y/N): {Style.RESET_ALL}").strip().lower()
        
        if multi_channel in ['y', 'yes']:
            messages = self.load_words()
            if not messages:
                print(f"{Fore.RED}[ERROR] No messages found{Style.RESET_ALL}")
                await asyncio.sleep(2)
                return
            
            channel_ids_input = input(f"{Fore.CYAN}[CHANNELS] Enter channel IDs (comma separated): {Style.RESET_ALL}").strip()
            if not channel_ids_input:
                print(f"{Fore.RED}[ERROR] Channel IDs required{Style.RESET_ALL}")
                await asyncio.sleep(2)
                return
            
            channel_ids = [cid.strip() for cid in channel_ids_input.split(',') if cid.strip()]
            if not channel_ids:
                print(f"{Fore.RED}[ERROR] Invalid channel IDs{Style.RESET_ALL}")
                await asyncio.sleep(2)
                return
            
            await self.spam_messages_multi_channel(guild_tokens, channel_ids, messages, user_ids)
        else:
            messages = self.load_words()
            if not messages:
                print(f"{Fore.RED}[ERROR] No messages found{Style.RESET_ALL}")
                await asyncio.sleep(2)
                return
            
            channel_id = input(f"{Fore.CYAN}[CHANNEL] ID: {Style.RESET_ALL}").strip()
            if not channel_id:
                print(f"{Fore.RED}[ERROR] Channel ID required{Style.RESET_ALL}")
                await asyncio.sleep(2)
                return
            
            await self.spam_messages_fast(guild_tokens, channel_id, messages, user_ids)

    async def spam_messages_multi_channel(self, tokens: List[str], channel_ids: List[str], messages: List[str], user_ids: List[str] = None):
        if not tokens or not messages or not channel_ids:
            print(f"{Fore.RED}[ERROR] Missing tokens, messages, or channels{Style.RESET_ALL}")
            return
        
        print(f"{Fore.MAGENTA}[SPAMMING] {len(tokens)} accounts to {len(channel_ids)} channels{Style.RESET_ALL}")
        
        ping_text = ""
        if user_ids:
            ping_text = " " + " ".join([f"<@{user_id}>" for user_id in user_ids])
        
        self.stats['start_time'] = time.time()
        message_index = 0
        channel_index = 0
        round_count = 0
        
        try:
            while self.running:
                round_count += 1
                current_message = messages[message_index % len(messages)]
                full_message = current_message + ping_text
                current_channel = channel_ids[channel_index % len(channel_ids)]
                
                tasks = []
                for i, token in enumerate(tokens):
                    task = self.send_message_fast(token, current_channel, full_message, i+1)
                    tasks.append(task)
                
                await asyncio.gather(*tasks, return_exceptions=True)
                
                message_index += 1
                channel_index += 1
                
                if message_index >= len(messages):
                    message_index = 0
                
                if channel_index >= len(channel_ids):
                    channel_index = 0
                
                self.print_stats()
                
                delay = random.uniform(*self.delay_range)
                await asyncio.sleep(delay)
                
        except KeyboardInterrupt:
            self.running = False
            print(f"{Fore.YELLOW}[STOPPED] Interrupted{Style.RESET_ALL}")
            self.print_final_stats(round_count)

    def is_valid_token_format(self, token: str) -> bool:
        if not token or not isinstance(token, str):
            return False
        
        parts = token.split('.')
        if len(parts) != 3:
            return False
        
        if len(parts[0]) < 20 or len(parts[1]) < 5 or len(parts[2]) < 20:
            return False
        
        import re
        base64_pattern = re.compile(r'^[A-Za-z0-9_-]+$')
        for part in parts:
            if not base64_pattern.match(part):
                return False
        
        return True
    
    async def check_captcha_required(self, token: str, semaphore: asyncio.Semaphore) -> bool:
        async with semaphore:
            headers = {
                'Authorization': token,
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
                'X-Super-Properties': 'eyJvcyI6IldpbmRvd3MiLCJicm93c2VyIjoiQ2hyb21lIiwiZGV2aWNlIjoiIiwic3lzdGVtX2xvY2FsZSI6ImVuLVVTIiwiYnJvd3Nlcl91c2VyX2FnZW50IjoiTW96aWxsYS81LjAgKFdpbmRvd3MgTlQgMTAuMDsgV2luNjQ7IHg2NCkgQXBwbGVXZWJLaXQvNTM3LjM2IChLSFRNTCwgbGlrZSBHZWNrbykgQ2hyb21lLzEyNi4wLjAuMCBTYWZhcmkvNTM3LjM2IiwiYnJvd3Nlcl92ZXJzaW9uIjoiMTI2LjAuMC4wIiwib3NfdmVyc2lvbiI6IjEwIiwicmVmZXJyZXIiOiIiLCJyZWZlcnJpbmdfZG9tYWluIjoiIiwicmVmZXJyaW5nX2N1cnJlbnQiOiIiLCJyZWZlcnJpbmRfZG9tYWluX2N1cnJlbnQiOiIiLCJyZWxlYXNlX2NoYW5uZWwiOiJzdGFibGUiLCJjbGllbnRfYnVpbGRfbnVtYmVyIjoyODUwNjMsImNsaWVudF9ldmVudF9zb3VyY2UiOm51bGx9',
                'X-Discord-Locale': 'en-US',
                'Origin': 'https://discord.com',
                'Referer': 'https://discord.com/channels/@me'
            }
            
            try:
                async with self.session.get('https://discord.com/api/v10/users/@me', headers=headers) as response:
                    if response.status == 200:
                        return False
                    elif response.status == 403:
                        try:
                            error_data = await response.json()
                            if 'captcha_key' in error_data or 'captcha_sitekey' in error_data:
                                return True
                        except:
                            pass
                        return False
                    else:
                        return False
            except Exception as e:
                print(f"{Fore.RED}[✗] CAPTCHA check error: {str(e)[:30]}{Style.RESET_ALL}")
                return False
    
    async def filter_captcha_tokens(self, tokens: List[str]) -> List[str]:
        semaphore = asyncio.Semaphore(self.max_concurrent)
        tasks = [self.check_captcha_required(token, semaphore) for token in tokens]
        
        token_captcha_pairs = list(zip(tokens, tasks))
        non_captcha_tokens = []
        
        batch_size = 10
        for i in range(0, len(token_captcha_pairs), batch_size):
            batch = token_captcha_pairs[i:i+batch_size]
            batch_tokens = [pair[0] for pair in batch]
            batch_checks = [pair[1] for pair in batch]
            
            results = await asyncio.gather(*batch_checks, return_exceptions=True)
            
            for j, result in enumerate(results):
                token = batch_tokens[j]
                
                if not (isinstance(result, bool) and result):
                    non_captcha_tokens.append(token)
        
        return non_captcha_tokens

if __name__ == "__main__":
    try:
        spammer = DiscordSpammer()
        asyncio.run(spammer.run())
    except KeyboardInterrupt:
        print(f"{Fore.YELLOW}Goodbye!{Style.RESET_ALL}")
    except Exception as e:
        print(f"{Fore.RED}Error: {str(e)}{Style.RESET_ALL}")
